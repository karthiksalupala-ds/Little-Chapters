"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";

import { AiAssistedTextarea, VoiceDictatedInput } from "@/components/ai-assisted-textarea";
import { uploadPrivateMedia } from "@/lib/blob-upload";
import { MAX_PROFILE_PHOTO_BYTES, profilePhotoExtension } from "@/lib/media-rules";

type ChildProfileFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  error?: string;
  submitLabel: string;
  userId: string;
  storageMode: "local" | "vercel-blob";
  childId?: string;
  values?: { name: string; dateOfBirth: string; notes: string; photoPath?: string | null };
};

export function ChildProfileForm({ action, error, submitLabel, userId, storageMode, childId, values }: ChildProfileFormProps) {
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const dateValue = values?.dateOfBirth
    ? values.dateOfBirth
    : "";

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    if (storageMode === "local") return;
    event.preventDefault();
    if (uploading) return;

    setUploadError("");
    setProgress(0);
    setUploading(true);
    const formData = new FormData(event.currentTarget);
    const photo = formData.get("photo");
    formData.delete("photo");

    try {
      if (photo instanceof File && photo.size > 0) {
        if (photo.size > MAX_PROFILE_PHOTO_BYTES) throw new Error("Profile photo must be 5 MB or smaller.");
        const extension = profilePhotoExtension(photo.type);
        if (!extension) throw new Error("Profile photo must be a JPG, PNG or WebP image.");
        const pathname = `users/${userId}/children/${crypto.randomUUID()}.${extension}`;
        const blob = await uploadPrivateMedia(pathname, photo, {
          purpose: "child-photo",
          ...(childId ? { childId } : {}),
          mime: photo.type,
        }, setProgress);
        formData.set("photoPath", blob.pathname);
        formData.set("photoMime", blob.contentType);
      }
      await action(formData);
    } catch (caught) {
      setUploadError(caught instanceof Error ? caught.message : "The profile could not be saved.");
      setUploading(false);
    }
  }

  return (
    <form action={action} className="profile-form" onSubmit={submitProfile}>
      {error || uploadError ? <p className="form-alert" role="alert">{uploadError || error}</p> : null}
      <div className="profile-photo-field">
        {values?.photoPath && childId ? <Image className="profile-photo-preview" src={`/api/child-photo/${childId}`} alt="" width={76} height={76} unoptimized /> : <div className="profile-photo-placeholder" aria-hidden="true">LC</div>}
        <div>
          <label className="field-label" htmlFor="photo">Profile photo <span>(optional)</span></label>
          <input className="profile-file-input" id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          <p>JPG, PNG or WebP · 5 MB maximum</p>
        </div>
      </div>
      <div className="profile-fields">
        <div className="field">
          <label className="field-label" htmlFor="name">Child&apos;s name</label>
          <VoiceDictatedInput context="profile" className="field-input" id="name" name="name" required minLength={2} maxLength={80} defaultValue={values?.name ?? ""} placeholder="Child's name" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="dateOfBirth">Date of birth</label>
          <input className="field-input" id="dateOfBirth" name="dateOfBirth" type="date" required max={new Date().toISOString().slice(0, 10)} defaultValue={dateValue} />
        </div>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="notes">A short description <span>(optional)</span></label>
        <AiAssistedTextarea context="profile" voiceInput className="field-input profile-textarea" id="notes" name="notes" maxLength={500} defaultValue={values?.notes ?? ""} placeholder="A few words about their personality, interests or this chapter..." />
      </div>
      {uploading ? <p className="upload-progress" role="status">Uploading profile photo · {progress}%</p> : null}
      <button className="button button-primary profile-submit" type="submit" disabled={uploading}>{uploading ? "Saving..." : submitLabel}</button>
    </form>
  );
}
