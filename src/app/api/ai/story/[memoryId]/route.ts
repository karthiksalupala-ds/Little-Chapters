import "server-only";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";

export async function POST(_request: Request, { params }: { params: Promise<{ memoryId: string }> }) {
  const user = await requireUser();
  const { memoryId } = await params;
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, child: { ownerId: user.id } },
    include: { child: { select: { name: true, dateOfBirth: true } } },
  });
  if (!memory) return Response.json({ error: "Memory not found." }, { status: 404 });

  try {
    const client = sarvamClient();
    const response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.7,
      max_tokens: 1500,
      messages: [
        {
          role: "system",
          content: "Write a warm, concise family story from only the provided memory. Do not invent facts, child details or events. Address the child naturally. Output plain story text, without markdown.",
        },
        {
          role: "user",
          content: JSON.stringify({
            childName: memory.child.name,
            title: memory.title,
            note: memory.body,
            transcript: memory.transcript,
            capturedAt: memory.capturedAt.toISOString().slice(0, 10),
          }),
        },
      ],
    });
    const content = response.choices[0]?.message?.content;
    const body = typeof content === "string" ? content.trim() : "";
    if (!body) return Response.json({ error: "Sarvam 105B did not return a story draft." }, { status: 502 });

    const story = await prisma.story.create({
      data: {
        childId: memory.childId,
        createdById: user.id,
        title: memory.title,
        ageLabel: "Memory story",
        body,
        memoryIds: JSON.stringify([memory.id]),
        languageCode: "en-IN",
        providerModel: "sarvam-105b",
        draftStatus: "draft",
        consentGiven: false,
      },
    });
    await prisma.memory.update({ where: { id: memory.id }, data: { aiStatus: "story_draft_created", aiError: null } });
    return Response.json({ storyId: story.id, body });
  } catch (error) {
    const message = sarvamErrorMessage(error);
    await prisma.memory.update({ where: { id: memory.id }, data: { aiStatus: "story_failed", aiError: message } });
    return Response.json({ error: message }, { status: 502 });
  }
}
