import "server-only";

import { BlobNotFoundError, del, issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { MEMORY_LIMITS, MAX_PROFILE_PHOTO_BYTES, isPrivateMediaUploadPath, isUserPrivateMediaPath, mediaNameMatches, profilePhotoExtension } from "@/lib/media-rules";
import { getMediaStorageMode } from "@/lib/vercel-blob-storage";
import { prisma } from "@/lib/prisma";

const payloadSchema = z.discriminatedUnion("purpose", [
  z.object({
    purpose: z.literal("memory"),
    childId: z.string().min(1).max(128),
    type: z.enum(["photo", "video", "voice"]),
    mime: z.string().min(1).max(100),
  }).strict(),
  z.object({
    purpose: z.literal("child-photo"),
    childId: z.string().min(1).max(128).optional(),
    mime: z.string().min(1).max(100),
  }).strict(),
]);

class UploadValidationError extends Error {
  constructor(message: string, readonly status: number = 400) {
    super(message);
  }
}

async function authorizeUpload(pathname: string, clientPayload: string | null) {
  const user = await getCurrentUser();
  if (!user) throw new UploadValidationError("Sign in before uploading private media.", 401);
  if (!clientPayload || clientPayload.length > 2048) throw new UploadValidationError("The upload request is invalid.");

  let rawPayload: unknown;
  try {
    rawPayload = JSON.parse(clientPayload);
  } catch {
    throw new UploadValidationError("The upload request is invalid.");
  }
  const parsed = payloadSchema.safeParse(rawPayload);
  if (!parsed.success) throw new UploadValidationError("The upload request is invalid.");

  if (parsed.data.purpose === "memory") {
    const { childId, type, mime } = parsed.data;
    const child = await prisma.child.findFirst({ where: { id: childId, ownerId: user.id }, select: { id: true } });
    if (!child) throw new UploadValidationError("That child profile could not be found.", 403);
    if (!isPrivateMediaUploadPath(pathname, user.id, "memories") || !mediaNameMatches(type, mime, pathname)) {
      throw new UploadValidationError("The file path or type does not match this memory.");
    }
    return { contentType: mime, maximumSizeInBytes: MEMORY_LIMITS[type] };
  }

  const { childId, mime } = parsed.data;
  if (childId) {
    const child = await prisma.child.findFirst({ where: { id: childId, ownerId: user.id }, select: { id: true } });
    if (!child) throw new UploadValidationError("That child profile could not be found.", 403);
  }
  const extension = profilePhotoExtension(mime);
  const filename = pathname.split("/").at(-1) ?? "";
  if (!extension || !isPrivateMediaUploadPath(pathname, user.id, "children") || !filename.endsWith(`.${extension}`)) {
    throw new UploadValidationError("Choose a JPG, PNG or WebP profile photo.");
  }
  return { contentType: mime, maximumSizeInBytes: MAX_PROFILE_PHOTO_BYTES };
}

export async function POST(request: Request) {
  try {
    if (getMediaStorageMode() !== "vercel-blob") {
      return Response.json({ error: "Private direct uploads are not enabled." }, { status: 404 });
    }

    const body: Parameters<typeof handleUploadPresigned>[0]["body"] = await request.json();
    const result = await handleUploadPresigned({
      request,
      body,
      getSignedToken: async (pathname, clientPayload) => {
        const rules = await authorizeUpload(pathname, clientPayload);
        const validUntil = Date.now() + 5 * 60_000;
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          allowedContentTypes: [rules.contentType],
          maximumSizeInBytes: rules.maximumSizeInBytes,
          validUntil,
        });
        return {
          token,
          urlOptions: {
            allowedContentTypes: [rules.contentType],
            maximumSizeInBytes: rules.maximumSizeInBytes,
            addRandomSuffix: false,
            allowOverwrite: false,
            validUntil,
          },
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Private media upload could not be authorized.", error);
    return Response.json({ error: "The private upload could not be prepared." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    if (getMediaStorageMode() !== "vercel-blob") {
      return Response.json({ error: "Private direct uploads are not enabled." }, { status: 404 });
    }
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Sign in before cleaning up an upload." }, { status: 401 });

    const body = await request.json();
    const parsed = z.object({ pathname: z.string().min(1).max(512) }).strict().safeParse(body);
    if (!parsed.success) return Response.json({ error: "The upload path is invalid." }, { status: 400 });

    const { pathname } = parsed.data;
    if (isUserPrivateMediaPath(pathname, user.id, "memories")) {
      const memory = await prisma.memory.findFirst({
        where: { mediaPath: pathname, child: { ownerId: user.id } },
        select: { id: true },
      });
      if (memory) return Response.json({ error: "The uploaded media is already in use." }, { status: 409 });
    } else if (isUserPrivateMediaPath(pathname, user.id, "children")) {
      const child = await prisma.child.findFirst({
        where: { photoPath: pathname, ownerId: user.id },
        select: { id: true },
      });
      if (child) return Response.json({ error: "The uploaded photo is already in use." }, { status: 409 });
    } else {
      return Response.json({ error: "The upload path is invalid." }, { status: 400 });
    }

    try {
      await del(pathname);
    } catch (error) {
      if (!(error instanceof BlobNotFoundError)) throw error;
    }
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Unattached private media could not be removed.", error);
    return Response.json({ error: "The uploaded media could not be removed." }, { status: 500 });
  }
}
