"use client";
/* eslint-disable @next/next/no-img-element -- blob previews and private authenticated media are rendered from dynamic URLs. */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileAudio, FileVideo, Image as ImageIcon, Mic, Square, Upload } from "lucide-react";

import { AiAssistedInput, AiAssistedTextarea } from "@/components/ai-assisted-textarea";
import { deleteUnattachedPrivateMedia, uploadPrivateMedia } from "@/lib/blob-upload";
import { mediaExtension, type MemoryMediaType } from "@/lib/media-rules";

type MemoryFormProps = {
  profiles: Array<{ id: string; name: string }>;
  defaultChildId?: string;
  milestones: Array<{ id: string; title: string }>;
  userId: string;
  storageMode: "local" | "vercel-blob";
};

const memoryTypes = [
  { value: "photo", label: "Photo", icon: ImageIcon, accept: "image/jpeg,image/png,image/webp" },
  { value: "video", label: "Video", icon: FileVideo, accept: "video/mp4,video/webm,video/quicktime" },
  { value: "voice", label: "Voice", icon: Mic, accept: "audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg" },
  { value: "written", label: "Written", icon: FileAudio, accept: "" },
] as const;

const MAX_RECORDING_SECONDS = 5 * 60;

function formatRecordingTime(seconds: number) {
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

export function MemoryForm({ profiles, defaultChildId, milestones, userId, storageMode }: MemoryFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingRequestRef = useRef(0);
  const recordingFailedRef = useRef(false);
  const [childId, setChildId] = useState(defaultChildId ?? profiles[0]?.id ?? "");
  const [type, setType] = useState<(typeof memoryTypes)[number]["value"]>("photo");
  const [fileName, setFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isStartingRecording, setIsStartingRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const activeType = memoryTypes.find((item) => item.value === type) ?? memoryTypes[0];

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => () => {
    recordingRequestRef.current += 1;
    if (recordingTimerRef.current !== null) window.clearInterval(recordingTimerRef.current);
    if (recorderRef.current) {
      recorderRef.current.ondataavailable = null;
      recorderRef.current.onstop = null;
      recorderRef.current.onerror = null;
      if (recorderRef.current.state === "recording") recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  function clearRecordingTimer() {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }

  function releaseMicrophone() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function selectFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setPreviewUrl(type === "written" ? "" : URL.createObjectURL(file));
  }

  function changeType(nextType: (typeof memoryTypes)[number]["value"]) {
    setType(nextType);
    setFileName("");
    setPreviewUrl("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  }

  async function startRecording() {
    if (isRecording || isStartingRecording) return;
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported in this browser. Choose an audio file instead.");
      return;
    }

    const requestId = ++recordingRequestRef.current;
    setIsStartingRecording(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (requestId !== recordingRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mimeTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      const mimeType = mimeTypes.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      streamRef.current = stream;
      recorderRef.current = recorder;
      recordingChunksRef.current = [];
      recordingFailedRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        clearRecordingTimer();
        releaseMicrophone();
        recorderRef.current = null;
        setIsRecording(false);
        setRecordingSeconds(0);

        if (recordingFailedRef.current) {
          recordingFailedRef.current = false;
          return;
        }

        const recordedMime = recorder.mimeType.split(";")[0].toLowerCase();
        const extensions: Record<string, string> = {
          "audio/webm": "webm",
          "audio/mp4": "m4a",
          "audio/ogg": "ogg",
          "audio/wav": "wav",
          "audio/mpeg": "mp3",
        };
        const extension = extensions[recordedMime];
        if (!extension || recordingChunksRef.current.length === 0) {
          setError("No voice note was captured. Please try recording again.");
          return;
        }

        const file = new File(recordingChunksRef.current, `voice-note-${Date.now()}.${extension}`, { type: recordedMime });
        recordingChunksRef.current = [];
        if (file.size > 25 * 1024 * 1024) {
          setError("This recording exceeds the 25 MB limit. Try a shorter voice note.");
          return;
        }

        const transfer = new DataTransfer();
        transfer.items.add(file);
        if (fileInputRef.current) fileInputRef.current.files = transfer.files;
        selectFile(file);
      };
      recorder.onerror = () => {
        recordingFailedRef.current = true;
        setError("The recording was interrupted. Please try again.");
        if (recorder.state === "recording") recorder.stop();
        else {
          clearRecordingTimer();
          releaseMicrophone();
          recorderRef.current = null;
          setIsRecording(false);
        }
      };

      if (fileInputRef.current) fileInputRef.current.value = "";
      setFileName("");
      setPreviewUrl("");
      setRecordingSeconds(0);
      recordingStartedAtRef.current = Date.now();
      recorder.start(1000);
      setIsStartingRecording(false);
      setIsRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        const startedAt = recordingStartedAtRef.current;
        if (startedAt === null) return;
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordingSeconds(elapsed);
        if (elapsed >= MAX_RECORDING_SECONDS) {
          setError("Recording stopped at the five-minute limit.");
          stopRecording();
        }
      }, 250);
    } catch (caught) {
      if (requestId !== recordingRequestRef.current) return;
      clearRecordingTimer();
      releaseMicrophone();
      recorderRef.current = null;
      setIsStartingRecording(false);
      setIsRecording(false);
      setError(caught instanceof Error && caught.name === "NotAllowedError"
        ? "Allow microphone access in your browser to record a voice memory."
        : "The microphone could not start. Choose an audio file or try again.");
    }
  }

  async function submitMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isRecording || isStartingRecording) {
      setError("Stop the recording before saving this memory.");
      return;
    }
    setError("");
    setProgress(0);
    setUploading(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    if (storageMode === "vercel-blob" && type !== "written") {
      const file = formData.get("media");
      const extension = file instanceof File ? mediaExtension(type as MemoryMediaType, file.type) : null;
      if (!(file instanceof File) || file.size === 0 || !extension) {
        setUploading(false);
        setError("Choose a supported file for this memory.");
        return;
      }
      try {
        const pathname = `users/${userId}/memories/${crypto.randomUUID()}.${extension}`;
        const blob = await uploadPrivateMedia(pathname, file, {
          purpose: "memory",
          childId,
          type,
          mime: file.type,
        }, setProgress);
        formData.delete("media");
        formData.set("mediaPath", blob.pathname);
        formData.set("mediaMime", blob.contentType);
      } catch (caught) {
        setUploading(false);
        setError(caught instanceof Error ? caught.message : "The file could not be uploaded. Please try again.");
        return;
      }
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/memories");
    xhr.upload.addEventListener("progress", (progressEvent) => {
      if (progressEvent.lengthComputable) setProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
    });
    xhr.addEventListener("load", () => {
      setUploading(false);
      let response: { id?: string; error?: string } = {};
      try { response = JSON.parse(xhr.responseText); } catch { response = { error: "We could not save this memory." }; }
      if (xhr.status >= 200 && xhr.status < 300 && response.id) {
        router.push(`/memories/${response.id}`);
        router.refresh();
      } else {
        setError(response.error ?? "We could not save this memory.");
        const uploadedPath = formData.get("mediaPath");
        if (typeof uploadedPath === "string" && uploadedPath) {
          void deleteUnattachedPrivateMedia(uploadedPath).catch((cleanupError: unknown) => {
            console.error("Could not clean up an unsaved memory upload.", cleanupError);
          });
        }
      }
    });
    xhr.addEventListener("error", () => {
      setUploading(false);
      setError("The upload could not be completed. Check the connection and try again.");
    });
    xhr.send(formData);
  }

  return (
    <form className="memory-form" onSubmit={submitMemory}>
      {error ? <p className="form-alert" role="alert">{error}</p> : null}
      <fieldset className="memory-type-picker" disabled={isRecording || isStartingRecording}>
        <legend>Memory type</legend>
        <div>
          {memoryTypes.map((item) => {
            const Icon = item.icon;
            return (
              <label className={type === item.value ? "active" : ""} key={item.value}>
                <input checked={type === item.value} name="type" onChange={() => changeType(item.value)} type="radio" value={item.value} />
                <Icon aria-hidden="true" size={18} /><span>{item.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="memory-form-grid">
        <div className="field">
          <label className="field-label" htmlFor="childId">Child profile</label>
          <select className="field-input" id="childId" name="childId" required value={childId} onChange={(event) => setChildId(event.target.value)}>
            {profiles.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="capturedAt">Memory date</label>
          <input className="field-input" id="capturedAt" name="capturedAt" type="date" required max={new Date().toISOString().slice(0, 10)} defaultValue={new Date().toISOString().slice(0, 10)} />
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="title">Title</label>
        <AiAssistedInput context="memory" field="title" className="field-input" id="title" name="title" required minLength={2} maxLength={120} placeholder="Give this moment a name" subjectFieldId="body" memoryType={type} disabled={uploading || isRecording || isStartingRecording} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="body">{type === "written" ? "Your story" : "Personal note"} <span>(optional)</span></label>
        <AiAssistedTextarea
          context="memory"
          voiceInput
          id="body"
          name="body"
          className={`field-input memory-textarea${type === "written" ? " memory-story-editor" : ""}`}
          maxLength={10000}
          required={type === "written"}
          placeholder={type === "written" ? "Write this memory exactly as you remember it..." : "Add the feeling, detail or little note behind this moment..."}
          subjectFieldId="title"
          memoryType={type}
          disabled={uploading || isRecording || isStartingRecording}
        />
      </div>

      {type !== "written" ? (
        <div
          className={`memory-dropzone${dragging ? " dragging" : ""}`}
          onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (!file) return;
            const transfer = new DataTransfer();
            transfer.items.add(file);
            if (fileInputRef.current) fileInputRef.current.files = transfer.files;
            selectFile(file);
          }}
        >
          <input ref={fileInputRef} id="media" name="media" type="file" accept={activeType.accept} required onChange={(event) => selectFile(event.target.files?.[0])} />
          {previewUrl && type === "photo" ? <img className="memory-file-preview" src={previewUrl} alt="Selected photo preview" /> : null}
          {previewUrl && type === "video" ? <video className="memory-file-preview" src={previewUrl} muted controls /> : null}
          {previewUrl && type === "voice" ? <audio className="memory-file-preview memory-audio-preview" src={previewUrl} controls preload="metadata" aria-label="Voice note preview" /> : null}
          <Upload aria-hidden="true" size={24} />
          <strong>{isRecording ? "Recording your voice note" : fileName || (type === "voice" ? "Record a voice note or choose an audio file" : `Choose or drop a ${type} file`)}</strong>
          {isRecording ? <span className="voice-recording-status" role="status"><i aria-hidden="true" />Recording · {formatRecordingTime(recordingSeconds)} / 05:00</span> : null}
          {!isRecording ? <span>{type === "photo" ? "JPG, PNG or WebP · 25 MB maximum" : type === "video" ? "MP4, WebM or MOV · 200 MB maximum" : "MP3, M4A, WAV, WebM or OGG · 25 MB maximum"}</span> : null}
          {type === "voice" ? (
            <div className="voice-recorder-actions">
              {isRecording
                ? <button className="voice-record-button voice-record-button-stop" type="button" onClick={stopRecording}><Square aria-hidden="true" size={15} fill="currentColor" />Stop recording</button>
                : <button className="voice-record-button" type="button" disabled={uploading || isStartingRecording} onClick={() => void startRecording()}><Mic aria-hidden="true" size={16} />{isStartingRecording ? "Starting microphone..." : fileName ? "Record again" : "Record voice note"}</button>}
              <button className="voice-browse-button" type="button" disabled={isRecording || isStartingRecording} onClick={() => fileInputRef.current?.click()}>Choose audio file</button>
            </div>
          ) : <button type="button" onClick={() => fileInputRef.current?.click()}>Browse files</button>}
        </div>
      ) : null}

      <div className="field">
        <label className="field-label" htmlFor="tags">Tags <span>(optional)</span></label>
        <AiAssistedInput context="memory" field="tags" className="field-input" id="tags" name="tags" maxLength={400} placeholder="birthday, firsts, family" subjectFieldId="title" memoryType={type} disabled={uploading || isRecording || isStartingRecording} />
      </div>
      {milestones.length ? (
        <div className="field">
          <label className="field-label" htmlFor="milestoneId">Milestone <span>(optional)</span></label>
          <select className="field-input" id="milestoneId" name="milestoneId" defaultValue="">
            <option value="">No milestone</option>
            {milestones.map((milestone) => <option key={milestone.id} value={milestone.id}>{milestone.title}</option>)}
          </select>
        </div>
      ) : null}

      {uploading ? <div className="memory-upload-progress" role="status"><span style={{ width: `${progress}%` }} /><p>Uploading securely · {progress}%</p></div> : null}
      <button className="button button-primary memory-submit" disabled={uploading || isRecording || isStartingRecording} type="submit">{uploading ? "Saving memory..." : "Save memory"}</button>
    </form>
  );
}
