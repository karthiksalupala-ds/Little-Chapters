import "server-only";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readPrivateMemoryFile } from "@/lib/memory-storage";
import { createPrivateBlobUrl } from "@/lib/vercel-blob-storage";

export async function GET(request: Request, { params }: { params: Promise<{ memoryId: string }> }) {
  const user = await requireUser();
  const { memoryId } = await params;
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, child: { ownerId: user.id } },
  });
  if (!memory?.mediaPath) return new Response("Memory media not found.", { status: 404 });

  if (memory.mediaPath.includes("/")) {
    const url = await createPrivateBlobUrl(memory.mediaPath, user.id, "memories");
    if (!url) return new Response("Memory media not found.", { status: 404 });
    return new Response(null, {
      status: 307,
      headers: {
        Location: url,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const buffer = await readPrivateMemoryFile(memory.mediaPath);
  if (!buffer) return new Response("Memory media not found.", { status: 404 });

  const range = request.headers.get("range");
  const mime = memory.mediaMime ?? "application/octet-stream";
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), buffer.length - 1) : buffer.length - 1;
      if (start <= end && start < buffer.length) {
        return new Response(buffer.subarray(start, end + 1), {
          status: 206,
          headers: {
            "Content-Type": mime,
            "Accept-Ranges": "bytes",
            "Content-Length": String(end - start + 1),
            "Content-Range": `bytes ${start}-${end}/${buffer.length}`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    }
  }

  return new Response(buffer, {
    headers: {
      "Content-Type": mime,
      "Accept-Ranges": "bytes",
      "Content-Length": String(buffer.length),
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
