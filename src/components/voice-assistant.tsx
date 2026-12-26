"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AudioLines, Check, LoaderCircle, Mic, Pencil, Square, X } from "lucide-react";

import { VoiceAssistantContext } from "@/components/voice-assistant-context";

const MAX_DICTATION_SECONDS = 25;
const VOICE_LANGUAGE_LABELS: Record<string, string> = {
  "en-IN": "English",
  "en-US": "English",
  "hi-IN": "Hindi",
  "te-IN": "Telugu",
};

type VoiceAssistantProviderProps = {
  children: ReactNode;
};

type TranscriptTarget = HTMLInputElement | HTMLTextAreaElement;

export function VoiceAssistantProvider({ children }: VoiceAssistantProviderProps) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<"idle" | "starting" | "recording" | "transcribing" | "complete">("idle");
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [languageCode, setLanguageCode] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [copyNotice, setCopyNotice] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingRequestRef = useRef(0);
  const failedRef = useRef(false);
  const openRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const insertRef = useRef<((value: string) => void) | null>(null);
  const focusedFieldRef = useRef<TranscriptTarget | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const closeHandlerRef = useRef<() => void>(() => undefined);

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

  function transcribe(blob: Blob) {
    const mimeType = blob.type.split(";")[0] || "audio/webm";
    const extension = mimeType === "audio/mp4" ? "m4a" : mimeType === "audio/ogg" ? "ogg" : "webm";
    const formData = new FormData();
    formData.append("file", new File([blob], `dictation.${extension}`, { type: mimeType }));
    const controller = new AbortController();
    abortRef.current = controller;
    setStage("transcribing");

    void (async () => {
      try {
        const response = await fetch("/api/ai/transcribe", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        const result = await response.json().catch(() => null) as {
          transcript?: string;
          languageCode?: string;
          error?: string;
        } | null;
        if (!response.ok || !result?.transcript?.trim()) {
          throw new Error(result?.error ?? "No speech was recognized. Try again in a quieter place.");
        }
        setTranscript(result.transcript.trim());
        setLanguageCode(result.languageCode ?? "");
        setEditing(false);
        setStage("complete");
      } catch (caught) {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "Voice transcription could not be completed.");
        setStage("idle");
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    })();
  }

  async function startRecording() {
    if (!openRef.current || stage === "starting" || stage === "recording" || stage === "transcribing") return;
    setError("");
    setCopyNotice("");
    setTranscript("");
    setLanguageCode("");
    setSeconds(0);
    setStage("starting");
    failedRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice input is not supported in this browser. Type your text instead.");
      setStage("idle");
      return;
    }

    const requestId = ++recordingRequestRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (requestId !== recordingRequestRef.current || !openRef.current) {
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
        setStage("idle");
        if (recorder.state === "recording") recorder.stop();
      };
      recorder.onstop = () => {
        clearTimer();
        releaseMicrophone();
        recorderRef.current = null;
        setSeconds(0);
        if (!openRef.current || failedRef.current) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        if (blob.size === 0) {
          setError("No voice was captured. Please try recording again.");
          setStage("idle");
          return;
        }
        transcribe(blob);
      };

      recorder.start(500);
      recordingStartedAtRef.current = Date.now();
      setStage("recording");
      timerRef.current = window.setInterval(() => {
        const startedAt = recordingStartedAtRef.current;
        if (startedAt === null) return;
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_DICTATION_SECONDS) stopRecording();
      }, 250);
    } catch (caught) {
      if (requestId !== recordingRequestRef.current || !openRef.current) return;
      releaseMicrophone();
      recorderRef.current = null;
      setError(caught instanceof Error && caught.name === "NotAllowedError"
        ? "Allow microphone access in your browser to use voice input."
        : "The microphone could not start. Type your text or try again.");
      setStage("idle");
    }
  }

  function stopRecording() {
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  }

  function closeVoiceAssistant() {
    openRef.current = false;
    recordingRequestRef.current += 1;
    clearTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      if (recorder.state !== "inactive") recorder.stop();
      recorderRef.current = null;
    }
    releaseMicrophone();
    chunksRef.current = [];
    insertRef.current = null;
    setOpen(false);
    setStage("idle");
    setError("");
    setCopyNotice("");
    setSeconds(0);
    const field = focusedFieldRef.current;
    if (field?.isConnected) window.setTimeout(() => field.focus(), 0);
  }

  closeHandlerRef.current = closeVoiceAssistant;

  function openVoiceAssistant(onTranscript?: (value: string) => void) {
    if (openRef.current) return;
    openRef.current = true;
    insertRef.current = onTranscript ?? null;
    setOpen(true);
    setStage("starting");
    setError("");
    setCopyNotice("");
    void startRecording();
  }

  function insertIntoFocusedField(value: string) {
    const field = focusedFieldRef.current;
    if (!field?.isConnected || field.disabled || field.readOnly) return false;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    const before = field.value.slice(0, start);
    const after = field.value.slice(end);
    const separatorBefore = before && !/\s$/.test(before) ? " " : "";
    const separatorAfter = after && !/^\s/.test(after) ? " " : "";
    field.setRangeText(`${separatorBefore}${value}${separatorAfter}`, start, end, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
    return true;
  }

  async function applyTranscript() {
    const value = transcript.trim();
    if (!value) {
      setError("There is no transcription to insert.");
      return;
    }

    try {
      if (insertRef.current) {
        insertRef.current(value);
        closeVoiceAssistant();
        return;
      }
      if (insertIntoFocusedField(value)) {
        closeVoiceAssistant();
        return;
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error("No text field is active and clipboard access is unavailable. Open the helper from a field's microphone.");
      }
      await navigator.clipboard.writeText(value);
      setCopyNotice("Copied. Paste it into any text field.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The transcription could not be inserted.");
    }
  }

  useEffect(() => {
    function trackFocusedField(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
      if (target.closest(".voice-assistant-dialog") || target.disabled || target.readOnly) return;
      if (target instanceof HTMLInputElement && !["text", "search", "email", "url", "tel"].includes(target.type)) return;
      focusedFieldRef.current = target;
    }
    document.addEventListener("focusin", trackFocusedField);
    return () => document.removeEventListener("focusin", trackFocusedField);
  }, []);

  useEffect(() => {
    if (open) closeButtonRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeHandlerRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => () => {
    openRef.current = false;
    recordingRequestRef.current += 1;
    clearTimer();
    abortRef.current?.abort();
    if (recorderRef.current) {
      recorderRef.current.ondataavailable = null;
      recorderRef.current.onstop = null;
      recorderRef.current.onerror = null;
      if (recorderRef.current.state !== "inactive") recorderRef.current.stop();
    }
    releaseMicrophone();
  }, []);

  const hasInsertTarget = Boolean(insertRef.current || focusedFieldRef.current?.isConnected);
  const languageLabel = VOICE_LANGUAGE_LABELS[languageCode] ?? languageCode;

  return (
    <VoiceAssistantContext.Provider value={{ openVoiceAssistant, isOpen: open }}>
      {children}
      <button
        aria-label="Open AI Voice Helper"
        aria-expanded={open}
        className="voice-assistant-launcher"
        disabled={open}
        onClick={() => openVoiceAssistant()}
        type="button"
      >
        <span className="voice-assistant-launcher-icon"><Mic aria-hidden="true" size={19} /></span>
        <span>Speak</span>
      </button>
      {open ? (
        <div className="voice-assistant-backdrop" onClick={(event) => {
          if (event.target === event.currentTarget) closeVoiceAssistant();
        }}>
          <section aria-labelledby="voice-assistant-title" aria-modal="true" className="voice-assistant-dialog" role="dialog">
            <header className="voice-assistant-header">
              <span className={`voice-assistant-logo${stage === "recording" || stage === "transcribing" ? " voice-assistant-logo-active" : ""}`} aria-hidden="true">
                <AudioLines size={20} />
              </span>
              <div>
                <h2 id="voice-assistant-title">AI Voice Helper</h2>
                <p>Speak. Transcribe. Add.</p>
              </div>
              <button ref={closeButtonRef} aria-label="Close voice helper" className="voice-assistant-close" onClick={closeVoiceAssistant} type="button"><X size={19} /></button>
            </header>
            <div className="voice-assistant-body">
              <div className={`voice-assistant-orb voice-assistant-orb-${stage}`} aria-hidden="true">
                {stage === "transcribing" ? <LoaderCircle size={27} /> : stage === "complete" ? <Check size={27} /> : <Mic size={27} />}
              </div>
              {stage === "starting" ? (
                <div className="voice-assistant-progress" role="status">
                  <strong>Connecting to your microphone...</strong>
                  <span>Allow microphone access if your browser asks.</span>
                </div>
              ) : null}
              {stage === "recording" ? (
                <div className="voice-assistant-progress" role="status">
                  <strong>Listening</strong>
                  <span>Speak in Telugu, Hindi, English or another supported language.</span>
                  <span className="voice-assistant-timer"><i aria-hidden="true" />00:{String(seconds).padStart(2, "0")}</span>
                </div>
              ) : null}
              {stage === "transcribing" ? (
                <div className="voice-assistant-progress" role="status">
                  <strong>Transcribing your voice...</strong>
                  <span>Your words will appear here for review.</span>
                </div>
              ) : null}
              {stage === "complete" ? (
                <div className="voice-assistant-result">
                  <strong>Transcription complete!</strong>
                  {languageCode && languageCode !== "unknown" ? <span className="voice-assistant-language">{languageLabel}</span> : null}
                  {editing ? (
                    <textarea aria-label="Edit transcription" autoFocus className="voice-assistant-transcript-edit" maxLength={10000} onChange={(event) => setTranscript(event.target.value)} value={transcript} />
                  ) : (
                    <blockquote>{transcript}</blockquote>
                  )}
                  <button className="voice-assistant-edit" onClick={() => setEditing((current) => !current)} type="button">
                    <Pencil aria-hidden="true" size={14} />{editing ? "Done editing" : "Edit"}
                  </button>
                </div>
              ) : null}
              {error ? <p className="voice-assistant-error" role="alert">{error}</p> : null}
              {copyNotice ? <p className="voice-assistant-copy-notice" role="status">{copyNotice}</p> : null}
              {stage === "idle" && !error ? (
                <div className="voice-assistant-progress">
                  <strong>Ready when you are</strong>
                  <span>We will transcribe your words so you can review them before adding them.</span>
                </div>
              ) : null}
            </div>
            <footer className="voice-assistant-actions">
              {stage === "recording" ? (
                <button className="button button-primary voice-assistant-stop" onClick={stopRecording} type="button"><Square aria-hidden="true" size={15} fill="currentColor" />Stop</button>
              ) : stage === "idle" ? (
                <button className="button button-primary" onClick={() => void startRecording()} type="button"><Mic aria-hidden="true" size={16} />Try again</button>
              ) : null}
              {stage === "complete" ? (
                <button className="button button-primary" onClick={() => void applyTranscript()} type="button">
                  {hasInsertTarget ? "Insert text" : "Copy text"}
                </button>
              ) : null}
              <button className="button button-secondary" onClick={closeVoiceAssistant} type="button">
                {stage === "complete" && copyNotice ? "Done" : "Cancel"}
              </button>
            </footer>
            <p className="voice-assistant-privacy">Sent securely to Sarvam for transcription. Review before inserting; nothing is saved automatically.</p>
          </section>
        </div>
      ) : null}
    </VoiceAssistantContext.Provider>
  );
}
