import "server-only";

import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sarvamChatText, sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";
import { DEFAULT_STORY_THEME_ID, STORY_THEMES, STORY_THEME_IDS } from "@/lib/story-themes";

const draftRequestSchema = z.object({
  childId: z.string().min(1).max(64),
  memoryIds: z.array(z.string().min(1).max(64)).min(1).max(8)
    .refine((ids) => new Set(ids).size === ids.length, "Choose each memory only once."),
  theme: z.enum(STORY_THEME_IDS).default(DEFAULT_STORY_THEME_ID),
  prompt: z.string().trim().max(240).optional(),
}).strict();

const draftResponseSchema = z.object({
  title: z.string().trim().min(1).max(100),
  body: z.string().trim().min(50).max(2200),
}).strict();

export async function POST(request: Request) {
  const user = await requireUser();
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Provide a valid story request." }, { status: 400 });
  }

  const parsed = draftRequestSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: "Choose one to eight memories and a valid child profile." }, { status: 400 });
  const { childId, memoryIds, prompt, theme } = parsed.data;

  const child = await prisma.child.findFirst({
    where: { id: childId, ownerId: user.id },
    select: { id: true, name: true },
  });
  if (!child) return Response.json({ error: "Child profile not found." }, { status: 404 });

  const memories = await prisma.memory.findMany({
    where: { id: { in: memoryIds }, childId: child.id, status: "approved" },
    select: { id: true, type: true, title: true, body: true, transcript: true, capturedAt: true },
  });
  if (memories.length !== memoryIds.length) {
    return Response.json({ error: "One or more selected memories are unavailable for this child." }, { status: 400 });
  }
  const sourceCharacters = memories.reduce(
    (total, memory) => total + memory.title.length + memory.body.length + (memory.transcript?.length ?? 0),
    0,
  );
  if (sourceCharacters > 12000) {
    return Response.json({ error: "These memories contain too much text for one story. Choose fewer memories or shorten their notes." }, { status: 413 });
  }

  let response;
  try {
    const client = sarvamClient();
    response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.65,
      max_tokens: 1800,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "birthday_story_draft",
          strict: true,
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              body: { type: "string" },
            },
            required: ["title", "body"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "system",
          content: "Create a warm, child-friendly birthday story from only the supplied family memories. Do not invent events, ages, places, quotes, family relationships, or details. Birthday framing can be celebratory, but present only sourced details as facts. Write 100–160 words in plain English. Return the required title and body fields.",
        },
        {
          role: "user",
          content: JSON.stringify({
            childName: child.name,
            storyTheme: STORY_THEMES[theme].guidance,
            parentDirection: prompt || "Write a joyful birthday story that gently connects these memories.",
            memories: memories.map((memory) => ({
              type: memory.type,
              title: memory.title,
              note: memory.body,
              voiceTranscript: memory.transcript,
              capturedAt: memory.capturedAt.toISOString().slice(0, 10),
            })),
          }),
        },
      ],
    });
  } catch (error) {
    return Response.json({ error: sarvamErrorMessage(error) }, { status: 502 });
  }

  const choice = response.choices[0];
  if (choice?.finish_reason === "length") {
    return Response.json({ error: "The story draft was cut short. Try again with fewer memories." }, { status: 502 });
  }
  const content = sarvamChatText(choice?.message?.content);
  if (!content) return Response.json({ error: "Sarvam returned an empty story draft. Please try again." }, { status: 502 });
  let generated: unknown;
  try {
    generated = JSON.parse(content);
  } catch {
    return Response.json({ error: "Sarvam returned a story in an unexpected format. Please try again." }, { status: 502 });
  }
  const draft = draftResponseSchema.safeParse(generated);
  if (!draft.success) {
    return Response.json({ error: "Sarvam returned an incomplete story draft. Please try again." }, { status: 502 });
  }

  const story = await prisma.story.create({
    data: {
      childId: child.id,
      createdById: user.id,
      title: draft.data.title,
      ageLabel: "Birthday keepsake",
      body: draft.data.body,
      memoryIds: JSON.stringify(memoryIds),
      languageCode: "en-IN",
      providerModel: "sarvam-105b",
      draftStatus: "draft",
      consentGiven: false,
    },
    select: { id: true },
  });
  return Response.json({ storyId: story.id });
}
