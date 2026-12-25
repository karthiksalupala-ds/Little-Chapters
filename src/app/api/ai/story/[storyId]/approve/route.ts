import "server-only";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, { params }: { params: Promise<{ storyId: string }> }) {
  const user = await requireUser();
  const { storyId } = await params;
  const body = await _request.json().catch(() => ({})) as { body?: string };
  const story = await prisma.story.findFirst({
    where: { id: storyId, child: { ownerId: user.id } },
  });
  if (!story) return Response.json({ error: "Story not found." }, { status: 404 });

  await prisma.story.update({
    where: { id: story.id },
    data: {
      consentGiven: true,
      ...(typeof body.body === "string" && body.body.trim() ? { body: body.body.trim() } : {}),
      approvedAt: new Date(),
      draftStatus: "approved",
      narrationStatus: "not_started",
    },
  });
  return Response.json({ approved: true });
}
