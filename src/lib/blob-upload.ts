"use client";

import { uploadPresigned } from "@vercel/blob/client";
import type { MemoryMediaType } from "@/lib/media-rules";

export type PrivateUploadPayload =
  | { purpose: "memory"; childId: string; type: MemoryMediaType; mime: string }
  | { purpose: "child-photo"; childId?: string; mime: string };

export async function uploadPrivateMedia(
  pathname: string,
  file: File,
  payload: PrivateUploadPayload,
  onProgress?: (percentage: number) => void,
) {
  return uploadPresigned(pathname, file, {
    access: "private",
    handleUploadUrl: "/api/uploads",
    clientPayload: JSON.stringify(payload),
    contentType: file.type,
    multipart: file.size > 5 * 1024 * 1024,
    onUploadProgress: ({ percentage }) => onProgress?.(percentage),
  });
}

export async function deleteUnattachedPrivateMedia(pathname: string) {
  const response = await fetch("/api/uploads", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pathname }),
  });
  if (!response.ok && response.status !== 404 && response.status !== 409) {
    throw new Error("The uploaded file could not be cleaned up.");
  }
}
