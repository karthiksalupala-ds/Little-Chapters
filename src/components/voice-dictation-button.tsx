"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

const MAX_DICTATION_SECONDS = 25;

type VoiceDictationButtonProps = {
  onTranscript: (transcript: string) => void;
  disabled?: boolean;
};

export function VoiceDictationButton({ onTranscript, disabled = false }: VoiceDictationButtonProps) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const failedRef = useRef(false);
  const recordingRequestRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [languageCode, setLanguageCode] = useState("");
  const [error, setError] = useState("");

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function releaseMicrophone() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  }

  async function transcribe(blob: Blob) {
    const mimeType = blob.type.split(";")[0] || "audio/webm";
    const extension = mimeType === "audio/mp4" ? "m4a" : mimeType === "audio/ogg" ? "ogg" : "webm";
    const formData = new FormData();
    formData.append("file", new File([blob], `dictation.${extension}`, { type: mimeType }));

    setTranscribing(true);
    try {
      const response = await fetch("/api/ai/transcribe", { method: "POST", body: formData });
      const result = await response.json().catch(() => null) as { transcript?: string; languageCode?: string; error?: string } | null;
      if (!response.ok || !result?.transcript?.trim()) {
        throw new Error(result?.error ?? "No speech was recognized. Try again in a quieter place.");
      }
      onTranscript(result.transcript.trim());
      setLanguageCode(result.languageCode ?? "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Voice transcription could not be completed.");
    } finally {
      setTranscribing(false);
    }
  }

  async function startRecording() {
    if (starting || recording || transcribing) return;
    setError("");
    setLanguageCode("");
    setSeconds(0);
    failedRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice input is not supported in this browser. Type your text instead.");
      return;
    }

    const requestId = ++recordingRequestRef.current;
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (requestId !== recordingRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      const mimeType = mimeTypes.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        failedRef.current = true;
        setError("The recording was interrupted. Please try again.");
        stopRecording();
      };
      recorder.onstop = () => {
        clearTimer();
        releaseMicrophone();
        recorderRef.current = null;
        setRecording(false);
        setSeconds(0);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        if (failedRef.current) return;
        if (blob.size === 0) {
          setError("No voice was captured. Please try recording again.");
          return;
        }
        void transcribe(blob);
      };

      recorder.start(500);
      setStarting(false);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((elapsed) => {
          const next = elapsed + 1;
          if (next >= MAX_DICTATION_SECONDS) stopRecording();
          return next;
        });
      }, 1000);
    } catch (caught) {
      if (requestId !== recordingRequestRef.current) return;
      releaseMicrophone();
      recorderRef.current = null;
      setStarting(false);
      setError(caught instanceof Error && caught.name === "NotAllowedError"
        ? "Allow microphone access in your browser to use voice input."
        : "The microphone could not start. Type your text or try again.");
    }
  }

  useEffect(() => () => {
    recordingRequestRef.current += 1;
    clearTimer();
    if (recorderRef.current) {
      recorderRef.current.ondataavailable = null;
      recorderRef.current.onstop = null;
      recorderRef.current.onerror = null;
      if (recorderRef.current.state === "recording") recorderRef.current.stop();
    }
    releaseMicrophone();
  }, []);

  return (
    <div className="voice-dictation-control">
      <button
        className={`voice-dictation-button${recording ? " voice-dictation-button-recording" : ""}`}
        type="button"
        disabled={starting || transcribing || (disabled && !recording)}
        aria-pressed={recording}
        onClick={recording ? stopRecording : () => void startRecording()}
      >
        {recording ? <Square aria-hidden="true" size={14} fill="currentColor" /> : <Mic aria-hidden="true" size={15} />}
        {recording ? `Stop · 00:${String(MAX_DICTATION_SECONDS - seconds).padStart(2, "0")}` : starting ? "Starting mic..." : transcribing ? "Transcribing..." : "Speak"}
      </button>
      {recording ? <span className="voice-dictation-status" role="status">Speak in Telugu, Hindi, English or another supported language.</span> : null}
      {transcribing ? <span className="voice-dictation-status" role="status">Transcribing your voice...</span> : null}
      {languageCode && languageCode !== "unknown" ? <span className="voice-dictation-status">Detected {languageCode}</span> : null}
      {error ? <span className="voice-dictation-error" role="alert">{error}</span> : null}
    </div>
  );
}
