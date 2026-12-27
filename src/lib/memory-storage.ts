import "server-only";

import { createReadStream } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";

import { deletePrivateBlob, getPrivateBlob } from "@/lib/vercel-blob-storage";
import { isUserPrivateMediaPath, MEMORY_LIMITS, mediaExtension, mediaNameMatches, type MemoryMediaType } from "@/lib/media-rules";

export { MEMORY_LIMITS, mediaExtension, mediaNameMatches };
export type { MemoryMediaType };

const MEMORY_MEDIA_ROOT = path.join(process.cwd(), "storage", "memories");

async function* streamChunks(stream: ReadableStream<Uint8Array<ArrayBufferLike>>) {
  const reader = stream.getReader();
  let complete = false;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        complete = true;
        return;
      }
      yield Buffer.from(chunk.value);
    }
  } finally {
    if (!complete) await reader.cancel();
    reader.releaseLock();
  }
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

export async function readPrivateMemoryStream(mediaPath: string, userId: string) {
  if (isUserPrivateMediaPath(mediaPath, userId, "memories")) {
    const blob = await getPrivateBlob(mediaPath, userId);
    if (!blob || blob.statusCode !== 200) return null;
    return { stream: Readable.from(streamChunks(blob.stream)), mime: blob.blob.contentType };
  }

  const filename = safeMemoryFilename(mediaPath);
  if (!filename) return null;
  return {
    stream: createReadStream(path.join(MEMORY_MEDIA_ROOT, filename)),
    mime: undefined,
  };
}

export async function deletePrivateMemoryFile(mediaPath: string | null, userId: string) {
  if (!mediaPath) return;
  if (isUserPrivateMediaPath(mediaPath, userId, "memories")) {
    await deletePrivateBlob(mediaPath, userId, "memories");
    return;
  }
  const filename = safeMemoryFilename(mediaPath);
  if (!filename) return;
  await unlink(path.join(MEMORY_MEDIA_ROOT, filename)).catch(() => undefined);
}
