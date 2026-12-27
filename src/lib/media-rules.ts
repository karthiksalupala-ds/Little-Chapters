export type MemoryMediaType = "photo" | "video" | "voice";
export type PrivateMediaCategory = "memories" | "children" | "stories";

export const MEMORY_LIMITS: Record<MemoryMediaType, number> = {
  photo: 25 * 1024 * 1024,
  video: 200 * 1024 * 1024,
  voice: 25 * 1024 * 1024,
};

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;

const mediaExtensions: Record<MemoryMediaType, Record<string, string>> = {
  photo: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
  video: { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" },
  voice: { "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/wav": "wav", "audio/webm": "webm", "audio/ogg": "ogg" },
};

const supportedExtensions: Record<string, string[]> = {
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

export function mediaExtension(type: MemoryMediaType, mime: string) {
  return mediaExtensions[type][mime] ?? null;
}

export function mediaNameMatches(type: MemoryMediaType, mime: string, filename: string) {
  const extension = mediaExtension(type, mime);
  if (!extension) return false;
  const name = filename.split("/").at(-1) ?? "";
  const dot = name.lastIndexOf(".");
  const nameExtension = dot >= 0 ? name.slice(dot).toLowerCase() : "";
  return supportedExtensions[extension]?.includes(nameExtension) ?? false;
}

export function profilePhotoExtension(mime: string) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  return extensions[mime] ?? null;
}

export function isUserPrivateMediaPath(
  pathname: string,
  userId: string,
  category: PrivateMediaCategory,
  scopeId?: string,
) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(userId) || pathname.length > 512) return false;
  const segments = pathname.split("/");
  const expectedLength = category === "stories" ? 5 : 4;
  if (segments.length !== expectedLength) return false;
  if (segments[0] !== "users" || segments[1] !== userId || segments[2] !== category) return false;
  if (category === "stories" && (!scopeId || segments[3] !== scopeId)) return false;
  return segments.every((segment) => /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,254}$/.test(segment) && segment !== "." && segment !== "..");
}

export function isPrivateMediaUploadPath(pathname: string, userId: string, category: "memories" | "children") {
  if (!isUserPrivateMediaPath(pathname, userId, category)) return false;
  const filename = pathname.split("/").at(-1) ?? "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z0-9]+$/i.test(filename);
}
