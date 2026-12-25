import "server-only";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ memoryId: string }> }) {
  const user = await requireUser();
  const { memoryId } = await params;
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, child: { ownerId: user.id } },
  });
  if (!memory) return Response.json({ error: "Memory not found." }, { status: 404 });

  const body = await request.json().catch(() => ({})) as { transcript?: string };
  if (typeof body.transcript !== "string" || body.transcript.trim().length > 10000) {
    return Response.json({ error: "Enter a valid transcript." }, { status: 400 });
  }
  await prisma.memory.update({
    where: { id: memory.id },
    data: { transcript: body.transcript.trim(), aiStatus: "transcript_reviewed", aiError: null },
  });
  return Response.json({ saved: true });
}
