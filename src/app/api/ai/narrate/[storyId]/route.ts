import "server-only";

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUserPrivateMediaPath } from "@/lib/media-rules";
import { sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";
import { STORY_NARRATION_SPEAKERS } from "@/lib/story-voices";
import { deletePrivateBlob, getMediaStorageMode, savePrivateBlob } from "@/lib/vercel-blob-storage";

const narrationRequestSchema = z.object({
  speaker: z.enum(STORY_NARRATION_SPEAKERS),
}).strict();

export async function POST(request: Request, { params }: { params: Promise<{ storyId: string }> }) {
  const user = await requireUser();
  const { storyId } = await params;
  const story = await prisma.story.findFirst({
    where: { id: storyId, consentGiven: true, child: { ownerId: user.id } },
  });
  if (!story) return Response.json({ error: "The story must exist and be approved before narration." }, { status: 403 });
  if (story.body.length > 2400) return Response.json({ error: "Approved stories must be 2,400 characters or fewer for one-pass narration." }, { status: 400 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Choose a narration voice and try again." }, { status: 400 });
  }
  const parsed = narrationRequestSchema.safeParse(payload);
  if (!parsed.success) return Response.json({ error: "Choose one of the available narration voices." }, { status: 400 });

  let storageMode: ReturnType<typeof getMediaStorageMode>;
  try {
    storageMode = getMediaStorageMode();
  } catch (error) {
    console.error("Private story narration storage is not configured.", error);
    return Response.json({ error: "Private media storage is not configured correctly." }, { status: 500 });
  }

  let encodedAudio: string | undefined;
  try {
    const client = sarvamClient();
    const response = await client.textToSpeech.convert({
      text: story.body,
      language_code: "en-IN",
      model: "bulbul:v4-flash",
      speaker: parsed.data.speaker,
      output_audio_codec: "wav",
      speech_sample_rate: 22050,
      pace: 0.92,
      temperature: 0.45,
      enable_preprocessing: true,
      enable_cached_responses: true,
    });
    encodedAudio = response.audios[0];
  } catch (error) {
    const message = sarvamErrorMessage(error);
    await prisma.story.update({ where: { id: story.id }, data: { narrationStatus: "failed" } }).catch((updateError: unknown) => {
      console.error("Could not record a failed narration attempt.", updateError);
    });
    return Response.json({ error: message }, { status: 502 });
  }
  if (!encodedAudio) return Response.json({ error: "Bulbul returned no audio." }, { status: 502 });

  let generatedAudioPath: string | null = null;
  try {
    const filename = `${randomUUID()}.wav`;
    const directory = path.join(process.cwd(), "storage", "stories");
    const audioPath = storageMode === "vercel-blob"
      ? `users/${story.createdById}/stories/${story.id}/${filename}`
      : filename;
    const audioBytes = Buffer.from(encodedAudio, "base64");
    if (storageMode === "vercel-blob") {
      generatedAudioPath = audioPath;
      await savePrivateBlob(audioPath, audioBytes, "audio/wav");
    } else {
      await mkdir(directory, { recursive: true });
      generatedAudioPath = path.join(directory, filename);
      await writeFile(generatedAudioPath, audioBytes, { mode: 0o600 });
    }

    await prisma.story.update({
      where: { id: story.id },
      data: { audioPath, narrationSpeaker: parsed.data.speaker, narrationStatus: "ready" },
    });
    generatedAudioPath = null;
    if (story.audioPath && isUserPrivateMediaPath(story.audioPath, story.createdById, "stories", story.id)) {
      await deletePrivateBlob(story.audioPath, story.createdById, "stories", story.id).catch((cleanupError: unknown) => {
        console.error("Could not remove replaced story narration.", cleanupError);
      });
    } else if (story.audioPath && path.basename(story.audioPath) === story.audioPath && /^[a-zA-Z0-9._-]+$/.test(story.audioPath)) {
      await rm(path.join(directory, story.audioPath), { force: true }).catch((cleanupError: unknown) => {
        console.error("Could not remove replaced story narration.", cleanupError);
      });
    }
    return Response.json({ ready: true, speaker: parsed.data.speaker, audioUrl: `/api/ai/story-audio/${story.id}` });
  } catch (error) {
    if (generatedAudioPath) {
      if (isUserPrivateMediaPath(generatedAudioPath, story.createdById, "stories", story.id)) {
        await deletePrivateBlob(generatedAudioPath, story.createdById, "stories", story.id).catch((cleanupError: unknown) => {
          console.error("Could not remove an incomplete story narration.", cleanupError);
        });
      } else {
        await rm(generatedAudioPath, { force: true }).catch((cleanupError: unknown) => {
          console.error("Could not remove an incomplete story narration.", cleanupError);
        });
      }
    }
    console.error("Generated narration could not be saved.", error);
    await prisma.story.update({ where: { id: story.id }, data: { narrationStatus: "failed" } }).catch((updateError: unknown) => {
      console.error("Could not record a failed narration save.", updateError);
    });
    return Response.json({ error: "Narration was generated but could not be saved. Please try again." }, { status: 500 });
  }
}
