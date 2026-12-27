import "server-only";

import { BlobNotFoundError, del, get, head, issueSignedToken, presignUrl, put } from "@vercel/blob";

import { isUserPrivateMediaPath, type PrivateMediaCategory } from "@/lib/media-rules";

export type MediaStorageMode = "local" | "vercel-blob";

export function getMediaStorageMode(): MediaStorageMode {
  const driver = process.env.MEDIA_STORAGE_DRIVER;
  if (driver === "vercel-blob") return driver;
  if (driver === "local") {
    if (process.env.VERCEL === "1") {
      throw new Error("Vercel deployments must use MEDIA_STORAGE_DRIVER=vercel-blob.");
    }
    return driver;
  }
  if (driver) throw new Error("MEDIA_STORAGE_DRIVER must be local or vercel-blob.");
  if (process.env.VERCEL === "1") {
    throw new Error("Set MEDIA_STORAGE_DRIVER=vercel-blob for Vercel deployments.");
  }
  return "local";
}

export async function savePrivateBlob(pathname: string, body: Buffer, contentType: string) {
  return put(pathname, body, {
    access: "private",
    contentType,
    addRandomSuffix: false,
    allowOverwrite: false,
  });
}

export async function verifyPrivateBlobUpload(
  pathname: string,
  userId: string,
  category: "memories" | "children",
  contentType: string,
  maximumSizeInBytes: number,
) {
  if (!isUserPrivateMediaPath(pathname, userId, category)) return null;

  let blob;
  try {
    blob = await head(pathname);
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }

  if (blob.size < 1 || blob.size > maximumSizeInBytes || blob.contentType !== contentType) return null;
  return { pathname: blob.pathname, contentType: blob.contentType, size: blob.size };
}

export async function createPrivateBlobUrl(
  pathname: string,
  userId: string,
  category: PrivateMediaCategory,
  scopeId?: string,
) {
  if (!isUserPrivateMediaPath(pathname, userId, category, scopeId)) return null;
  const validUntil = Date.now() + 60_000;
  const signedToken = await issueSignedToken({
    pathname,
    operations: ["get"],
    validUntil,
  });
  const { presignedUrl } = await presignUrl(signedToken, {
    operation: "get",
    pathname,
    access: "private",
    validUntil,
  });
  return presignedUrl;
}

export async function getPrivateBlob(pathname: string, userId: string) {
  if (!isUserPrivateMediaPath(pathname, userId, "memories")) return null;
  return get(pathname, { access: "private" });
}

export async function deletePrivateBlob(
  pathname: string | null,
  userId: string,
  category: PrivateMediaCategory,
  scopeId?: string,
) {
  if (!pathname || !isUserPrivateMediaPath(pathname, userId, category, scopeId)) return;
  await del(pathname);
}
