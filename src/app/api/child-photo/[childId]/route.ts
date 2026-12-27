import "server-only";

import path from "node:path";
import { readFile } from "node:fs/promises";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPrivateBlobUrl } from "@/lib/vercel-blob-storage";
import { isUserPrivateMediaPath } from "@/lib/media-rules";

export async function GET(_request: Request, { params }: { params: Promise<{ childId: string }> }) {
  const user = await requireUser();
  const { childId } = await params;
  const child = await prisma.child.findFirst({
    where: { id: childId, ownerId: user.id },
  });
  if (!child?.photoPath) return new Response("Profile photo not found.", { status: 404 });

  if (child.photoPath.includes("/")) {
    const url = await createPrivateBlobUrl(child.photoPath, user.id, "children");
    if (!url) return new Response("Profile photo not found.", { status: 404 });
    return new Response(null, {
      status: 307,
      headers: { Location: url, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  }

  if (isUserPrivateMediaPath(child.photoPath, user.id, "children")) {
    return new Response("Profile photo not found.", { status: 404 });
  }
  if (path.basename(child.photoPath) !== child.photoPath || !/^[a-zA-Z0-9._-]+$/.test(child.photoPath)) {
    return new Response("Profile photo not found.", { status: 404 });
  }

  try {
    const buffer = await readFile(path.join(process.cwd(), "storage", "children", child.photoPath));
    const extension = path.extname(child.photoPath).toLowerCase();
    const mime = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
    return new Response(buffer, {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Profile photo not found.", { status: 404 });
  }
}
