"use client";
/* eslint-disable @next/next/no-img-element -- blob previews and private authenticated media are rendered from dynamic URLs. */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileAudio, FileVideo, Image as ImageIcon, Mic, Upload } from "lucide-react";

type MemoryFormProps = {
  profiles: Array<{ id: string; name: string }>;
  defaultChildId?: string;
  milestones: Array<{ id: string; title: string }>;
};

const memoryTypes = [
  { value: "photo", label: "Photo", icon: ImageIcon, accept: "image/jpeg,image/png,image/webp" },
  { value: "video", label: "Video", icon: FileVideo, accept: "video/mp4,video/webm,video/quicktime" },
  { value: "voice", label: "Voice", icon: Mic, accept: "audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg" },
  { value: "written", label: "Written", icon: FileAudio, accept: "" },
] as const;

export function MemoryForm({ profiles, defaultChildId, milestones }: MemoryFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<(typeof memoryTypes)[number]["value"]>("photo");
  const [fileName, setFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const activeType = memoryTypes.find((item) => item.value === type) ?? memoryTypes[0];

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function selectFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(type === "photo" || type === "video" ? URL.createObjectURL(file) : "");
  }

  function changeType(nextType: (typeof memoryTypes)[number]["value"]) {
    setType(nextType);
    setFileName("");
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return "";
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function submitMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setProgress(0);
    setUploading(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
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
      <fieldset className="memory-type-picker">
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
          <select className="field-input" id="childId" name="childId" required defaultValue={defaultChildId ?? profiles[0]?.id ?? ""}>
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
        <input className="field-input" id="title" name="title" required minLength={2} maxLength={120} placeholder="Give this moment a name" />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="body">{type === "written" ? "Your story" : "Personal note"} <span>(optional)</span></label>
        <textarea className={`field-input memory-textarea${type === "written" ? " memory-story-editor" : ""}`} id="body" name="body" maxLength={10000} required={type === "written"} placeholder={type === "written" ? "Write this memory exactly as you remember it..." : "Add the feeling, detail or little note behind this moment..."} />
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
          <Upload aria-hidden="true" size={24} />
          <strong>{fileName || `Choose or drop a ${type} file`}</strong>
          <span>{type === "photo" ? "JPG, PNG or WebP · 25 MB maximum" : type === "video" ? "MP4, WebM or MOV · 200 MB maximum" : "MP3, M4A, WAV, WebM or OGG · 25 MB maximum"}</span>
          <button type="button" onClick={() => fileInputRef.current?.click()}>Browse files</button>
        </div>
      ) : null}

      <div className="field">
        <label className="field-label" htmlFor="tags">Tags <span>(optional)</span></label>
        <input className="field-input" id="tags" name="tags" maxLength={400} placeholder="birthday, firsts, family" />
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
      <button className="button button-primary memory-submit" disabled={uploading} type="submit">{uploading ? "Saving memory..." : "Save memory"}</button>
    </form>
  );
}
