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
    let tags: string[] = [];
    try { tags = JSON.parse(memory.tags) as string[]; } catch { tags = []; }
    const response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.2,
      max_tokens: 500,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You organise family childhood memories. Return only valid JSON with this shape: {\"title\":\"...\",\"tags\":[\"...\"],\"category\":\"...\"}. Keep it warm, specific, and concise. Never invent facts not present in the memory.",
        },
        {
          role: "user",
          content: JSON.stringify({
            childName: memory.child.name,
            memoryType: memory.type,
            title: memory.title,
            note: memory.body,
            transcript: memory.transcript,
            existingTags: tags,
            capturedAt: memory.capturedAt.toISOString().slice(0, 10),
          }),
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    const text = typeof content === "string" ? content : "";
    let suggestion: { title?: string; tags?: string[]; category?: string } = {};
    try { suggestion = JSON.parse(text); } catch { suggestion = {}; }
    if (!suggestion.title) return Response.json({ error: "Sarvam 105B did not return a usable suggestion." }, { status: 502 });

    await prisma.assistantMessage.create({
      data: {
        userId: user.id,
        childId: memory.childId,
        role: "assistant",
        content: JSON.stringify(suggestion),
      },
    });
    await prisma.memory.update({
      where: { id: memory.id },
      data: { aiStatus: "organized", aiError: null, category: suggestion.category || memory.category },
    });

    return Response.json({
      title: suggestion.title,
      tags: Array.isArray(suggestion.tags) ? suggestion.tags.slice(0, 12) : [],
    });
  } catch (error) {
    const message = sarvamErrorMessage(error);
    await prisma.memory.update({ where: { id: memory.id }, data: { aiStatus: "organization_failed", aiError: message } });
    return Response.json({ error: message }, { status: 502 });
  }
}
