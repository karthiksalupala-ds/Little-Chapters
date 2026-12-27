import "server-only";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deletePrivateMemoryFile, savePrivateMemoryFile } from "@/lib/memory-storage";
import { MEMORY_LIMITS, isPrivateMediaUploadPath, mediaNameMatches } from "@/lib/media-rules";
import { getMediaStorageMode, verifyPrivateBlobUpload } from "@/lib/vercel-blob-storage";
import { memorySchema } from "@/lib/validators/memory";

export async function POST(request: Request) {
  const user = await requireUser();
  const formData = await request.formData();

  const tagsValue = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);

  const parsed = memorySchema.safeParse({
    childId: String(formData.get("childId") ?? ""),
    type: String(formData.get("type") ?? ""),
    title: formData.get("title"),
    body: formData.get("body") ?? "",
    capturedAt: formData.get("capturedAt"),
    tags: tagsValue,
    milestoneId: null,
  });

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Please check the memory details." }, { status: 400 });
  }

  const child = await prisma.child.findFirst({
    where: { id: parsed.data.childId, ownerId: user.id },
  });
  if (!child) return Response.json({ error: "That child profile could not be found." }, { status: 403 });

  if (parsed.data.type === "written") {
    if (!parsed.data.body) return Response.json({ error: "Add the story content for this written memory." }, { status: 400 });
  }

  if (parsed.data.milestoneId) {
    const milestone = await prisma.milestone.findFirst({
      where: { id: parsed.data.milestoneId, childId: child.id, child: { ownerId: user.id } },
    });
    if (!milestone) return Response.json({ error: "That milestone could not be found." }, { status: 403 });
  }

  let media: { filename: string; mime: string } | null = null;
  let mediaAttached = false;
  const storageMode = getMediaStorageMode();
  try {
    if (parsed.data.type !== "written") {
      const file = formData.get("media");
      if (storageMode === "vercel-blob") {
        if (file instanceof File && file.size > 0) {
          return Response.json({ error: "Upload the file directly to private storage before saving this memory." }, { status: 400 });
        }
        const pathname = String(formData.get("mediaPath") ?? "");
        const mime = String(formData.get("mediaMime") ?? "");
        if (!isPrivateMediaUploadPath(pathname, user.id, "memories") || !mediaNameMatches(parsed.data.type, mime, pathname)) {
          return Response.json({ error: "The uploaded file path or type does not match this memory." }, { status: 400 });
        }
        const verified = await verifyPrivateBlobUpload(pathname, user.id, "memories", mime, MEMORY_LIMITS[parsed.data.type]);
        if (!verified) return Response.json({ error: "The uploaded file is missing or invalid. Please upload it again." }, { status: 400 });
        media = { filename: verified.pathname, mime: verified.contentType };
      } else {
        if (formData.has("mediaPath")) {
          return Response.json({ error: "A private storage path cannot be used with local uploads." }, { status: 400 });
        }
        if (!(file instanceof File)) return Response.json({ error: "Choose a file for this memory." }, { status: 400 });
        if (!mediaNameMatches(parsed.data.type, file.type, file.name)) {
          return Response.json({ error: "The file name or extension does not match the selected memory type." }, { status: 400 });
        }
        media = await savePrivateMemoryFile(parsed.data.type, file);
      }
    }

    const memory = await prisma.memory.create({
      data: {
        childId: child.id,
        createdById: user.id,
        type: parsed.data.type,
        title: parsed.data.title,
        body: parsed.data.body,
        capturedAt: new Date(`${parsed.data.capturedAt}T00:00:00.000Z`),
        tags: JSON.stringify(parsed.data.tags),
        milestoneId: parsed.data.milestoneId,
        mediaPath: media?.filename ?? null,
        mediaMime: media?.mime ?? null,
      },
    });
    mediaAttached = true;

    revalidatePath("/", "layout");
    return Response.json({ id: memory.id }, { status: 201 });
  } catch (error) {
    if (media && !mediaAttached) {
      await deletePrivateMemoryFile(media.filename, user.id).catch((cleanupError: unknown) => {
        console.error("Could not remove an unassigned memory upload.", cleanupError);
      });
    }
    return Response.json({ error: error instanceof Error ? error.message : "We could not save this memory." }, { status: 400 });
  }
}
