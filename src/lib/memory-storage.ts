import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type MemoryMediaType = "photo" | "video" | "voice";

const MEMORY_MEDIA_ROOT = path.join(process.cwd(), "storage", "memories");

export const MEMORY_LIMITS: Record<MemoryMediaType, number> = {
  photo: 25 * 1024 * 1024,
  video: 200 * 1024 * 1024,
  voice: 25 * 1024 * 1024,
};

export function mediaExtension(type: MemoryMediaType, mime: string) {
  const map: Record<MemoryMediaType, Record<string, string>> = {
    photo: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
    video: { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" },
    voice: { "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/wav": "wav", "audio/webm": "webm", "audio/ogg": "ogg" },
  };
  return map[type][mime] ?? null;
}

export function mediaNameMatches(type: MemoryMediaType, mime: string, filename: string) {
  const extension = mediaExtension(type, mime);
  if (!extension) return false;
  const nameExtension = path.extname(filename).toLowerCase();
  const allowedExtensions: Record<string, string[]> = {
    jpg: [".jpg", ".jpeg"],
    png: [".png"],
    webp: [".webp"],
    mp4: [".mp4", ".m4v"],
    webm: [".webm"],
    mov: [".mov"],
    mp3: [".mp3"],
    m4a: [".m4a", ".mp4"],
    wav: [".wav"],
    ogg: [".ogg", ".oga"],
  };
  return allowedExtensions[extension]?.includes(nameExtension) ?? false;
}

export async function savePrivateMemoryFile(type: MemoryMediaType, file: File) {
  if (file.size === 0) throw new Error("The selected file is empty.");
  if (file.size > MEMORY_LIMITS[type]) {
    throw new Error(`This ${type} file exceeds the ${type === "video" ? "200 MB" : "25 MB"} limit.`);
  }

  const extension = mediaExtension(type, file.type);
  if (!extension) throw new Error(`Unsupported ${type} file type.`);

  await mkdir(MEMORY_MEDIA_ROOT, { recursive: true });
  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(MEMORY_MEDIA_ROOT, filename), Buffer.from(await file.arrayBuffer()), { mode: 0o600 });
  return { filename, mime: file.type };
}

export function safeMemoryFilename(mediaPath: string) {
  if (!mediaPath || path.basename(mediaPath) !== mediaPath || !/^[a-zA-Z0-9._-]+$/.test(mediaPath)) return null;
  return mediaPath;
}

export async function readPrivateMemoryFile(mediaPath: string) {
  const filename = safeMemoryFilename(mediaPath);
  if (!filename) return null;
  try {
    return await readFile(path.join(MEMORY_MEDIA_ROOT, filename));
  } catch {
    return null;
  }
}

export async function deletePrivateMemoryFile(mediaPath: string | null) {
  if (!mediaPath) return;
  const filename = safeMemoryFilename(mediaPath);
  if (!filename) return;
  await unlink(path.join(MEMORY_MEDIA_ROOT, filename)).catch(() => undefined);
}
