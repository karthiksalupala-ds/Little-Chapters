import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPrivateBlobUrl } from "@/lib/vercel-blob-storage";
import { isUserPrivateMediaPath } from "@/lib/media-rules";

export async function GET(_request: Request, { params }: { params: Promise<{ storyId: string }> }) {
  const user = await requireUser();
  const { storyId } = await params;
  const story = await prisma.story.findFirst({
    where: { id: storyId, child: { ownerId: user.id } },
  });
  if (!story?.audioPath) return new Response("Narration not found.", { status: 404 });
  if (story.audioPath.includes("/")) {
    const url = await createPrivateBlobUrl(story.audioPath, story.createdById, "stories", story.id);
    if (!url) return new Response("Narration not found.", { status: 404 });
    return new Response(null, {
      status: 307,
      headers: { Location: url, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  }
  if (isUserPrivateMediaPath(story.audioPath, story.createdById, "stories", story.id)) {
    return new Response("Narration not found.", { status: 404 });
  }
  if (path.basename(story.audioPath) !== story.audioPath || !/^[a-zA-Z0-9._-]+$/.test(story.audioPath)) {
    return new Response("Narration not found.", { status: 404 });
  }
  try {
    const buffer = await readFile(path.join(process.cwd(), "storage", "stories", story.audioPath));
    return new Response(buffer, {
      headers: {
        "Content-Type": "audio/wav",
        "Accept-Ranges": "bytes",
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Narration not found.", { status: 404 });
  }
}
