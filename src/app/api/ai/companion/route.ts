import "server-only";

import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { sarvamChatText, sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";

const conversationSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(1600),
  }).strict()).min(1).max(10),
}).strict().refine((value) => value.messages.at(-1)?.role === "user")
  .refine((value) => value.messages.reduce((total, message) => total + message.content.length, 0) <= 8000);

export async function POST(request: Request) {
  await requireUser();

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send a valid message to the companion." }, { status: 400 });
  }

  const parsed = conversationSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: "That conversation is too long. Start a fresh chat and try again." }, { status: 400 });

  try {
    const client = sarvamClient();
    const response = await client.chat.completionsV2({
      model: "sarvam-105b",
      temperature: 0.6,
      max_tokens: 1500,
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content: "You are Little Chapters, a kind, practical companion for parents preserving childhood memories. Help parents think of details to capture, phrase their own notes, and understand the app. Reply in the language the parent uses, including natural Telugu-English mix when appropriate. Be concise and warm. Never invent facts about a child or claim you can see their family memories. When helping write a memory, ask for the parent's real details and use only those details. Do not provide medical or developmental diagnoses; for health concerns, encourage a qualified professional, and for immediate danger encourage local emergency support. You cannot create, edit, save, or approve memories; parents stay in control.",
        },
        ...parsed.data.messages,
      ],
    });

    const choice = response.choices[0];
    const reply = sarvamChatText(choice?.message?.content);
    if (!reply || choice?.finish_reason === "length") {
      const error = choice?.finish_reason === "length"
        ? "The reply was cut short. Please try a shorter message."
        : "The companion could not form a reply. Please try again.";
      return Response.json({ error }, { status: 502 });
    }

    return Response.json({ reply });
  } catch (error) {
    return Response.json({ error: sarvamErrorMessage(error) }, { status: 502 });
  }
}
