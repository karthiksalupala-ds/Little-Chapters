import "server-only";

import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const approvalSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  body: z.string().trim().min(1).max(2400).optional(),
}).strict();

export async function POST(request: Request, { params }: { params: Promise<{ storyId: string }> }) {
  const user = await requireUser();
  const { storyId } = await params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Provide a valid story review." }, { status: 400 });
  }
  const parsed = approvalSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: "The story title or body is invalid." }, { status: 400 });

  const story = await prisma.story.findFirst({
    where: { id: storyId, child: { ownerId: user.id } },
  });
  if (!story) return Response.json({ error: "Story not found." }, { status: 404 });
  if (story.draftStatus !== "draft" || story.consentGiven) {
    return Response.json({ error: "This story has already been approved." }, { status: 409 });
  }
  const title = parsed.data.title ?? story.title;
  const body = parsed.data.body ?? story.body;
  if (!title || !body.trim()) return Response.json({ error: "A title and story body are required." }, { status: 400 });

  await prisma.story.update({
    where: { id: story.id },
    data: {
      title,
      body,
      consentGiven: true,
      approvedAt: new Date(),
      draftStatus: "approved",
      narrationStatus: "not_started",
      audioPath: null,
    },
  });
  return Response.json({ approved: true });
}
