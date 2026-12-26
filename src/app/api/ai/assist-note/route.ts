import "server-only";

import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { sarvamChatText, sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";

const noteRequestSchema = z.object({
  context: z.enum(["memory", "profile", "milestone", "story"]),
  field: z.enum(["note", "title", "tags", "category", "direction", "storyTitle", "storyBody"]).default("note"),
  title: z.string().trim().max(120),
  note: z.string().trim().max(10000),
  type: z.enum(["photo", "video", "voice", "written"]).optional(),
}).strict();

export async function POST(request: Request) {
  await requireUser();

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Provide valid note details." }, { status: 400 });
  }

  const parsed = noteRequestSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: "The note details are invalid. Please check the text and try again." }, { status: 400 });

  try {
    const client = sarvamClient();
    const contextInstructions = {
      memory: "Help phrase a warm, personal childhood-memory note.",
      profile: "Help write a brief, respectful child-profile description. Do not infer diagnoses, traits, or identity.",
      milestone: "Help phrase a concise note about a child's milestone.",
      story: "Help a parent shape a warm, child-friendly family story.",
    } as const;
    const fieldInstructions = {
      note: "Improve the supplied note while preserving its meaning.",
      title: "Suggest one short, descriptive title based only on the supplied details.",
      tags: "Suggest 3 to 6 concise, relevant tags, separated by commas.",
      category: "Suggest one concise category of one to three words.",
      direction: "Suggest one short creative direction for a story, without adding unsupported facts.",
      storyTitle: "Suggest one warm, child-friendly story title.",
      storyBody: "Improve the supplied story while preserving its meaning and every factual detail.",
    } as const;
    const response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.3,
      max_tokens: 1800,
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content: `${contextInstructions[parsed.data.context]} ${fieldInstructions[parsed.data.field]} Reply in the language used by the parent. Use only the facts they supplied: do not invent events, dates, feelings, quotes, names, or details, and do not imply you saw any photo, video, or audio. Keep the parent's voice. If there is not enough information to write honestly, ask up to three gentle questions instead. Return only the suggested wording or questions, without markdown or a preface.`,
        },
        {
          role: "user",
          content: JSON.stringify(parsed.data),
        },
      ],
    });

    const choice = response.choices[0];
    const suggestion = sarvamChatText(choice?.message?.content);
    if (!suggestion || choice?.finish_reason === "length") {
      const error = choice?.finish_reason === "length"
        ? "The note suggestion was cut short. Try again with a few more details."
        : "Sarvam 105B did not return a note suggestion.";
      return Response.json({ error }, { status: 502 });
    }

    return Response.json({ suggestion });
  } catch (error) {
    return Response.json({ error: sarvamErrorMessage(error) }, { status: 502 });
  }
}
