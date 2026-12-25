import "server-only";

import { createReadStream } from "node:fs";
import path from "node:path";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeMemoryFilename } from "@/lib/memory-storage";
import { sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";

export async function POST(_request: Request, { params }: { params: Promise<{ memoryId: string }> }) {
  const user = await requireUser();
  const { memoryId } = await params;
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, child: { ownerId: user.id } },
  });
  if (!memory) return Response.json({ error: "Memory not found." }, { status: 404 });
  if (memory.type !== "voice" || !memory.mediaPath) {
    return Response.json({ error: "Saaras transcription is available only for voice memories." }, { status: 400 });
  }

  const filename = safeMemoryFilename(memory.mediaPath);
  if (!filename) return Response.json({ error: "The voice file is unavailable." }, { status: 404 });

  try {
    const client = sarvamClient();
    const response = await client.speechToText.transcribe({
      file: createReadStream(path.join(process.cwd(), "storage", "memories", filename)),
      model: "saaras:v4",
      mode: "transcribe",
      language_code: "unknown",
    });

    await prisma.memory.update({
      where: { id: memory.id },
      data: {
        transcript: response.transcript,
        transcriptLanguage: response.language_code ?? "unknown",
        aiStatus: "transcribed",
        aiError: null,
      },
    });

    await prisma.assistantMessage.create({
      data: {
        userId: user.id,
        childId: memory.childId,
        role: "system",
        content: `Saaras v4 transcripted memory ${memory.id}.`,
      },
    });

    return Response.json({ transcript: response.transcript, languageCode: response.language_code ?? "unknown" });
  } catch (error) {
    const message = sarvamErrorMessage(error);
    await prisma.memory.update({
      where: { id: memory.id },
      data: { aiStatus: "transcription_failed", aiError: message },
    });
    return Response.json({ error: message }, { status: 502 });
  }
}
