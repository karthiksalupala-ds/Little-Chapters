import "server-only";

import { requireUser } from "@/lib/auth";
import { sarvamClient, sarvamErrorMessage } from "@/lib/sarvam";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const SUPPORTED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/webm",
  "audio/ogg",
]);

export async function POST(request: Request) {
  await requireUser();

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Provide a recorded audio clip to transcribe." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Provide a recorded audio clip to transcribe." }, { status: 400 });
  if (file.size === 0) return Response.json({ error: "The recording is empty. Please try again." }, { status: 400 });
  if (file.size > MAX_AUDIO_BYTES) return Response.json({ error: "The recording is too large. Keep dictation short and try again." }, { status: 413 });

  const mimeType = file.type.split(";")[0].toLowerCase();
  if (!SUPPORTED_AUDIO_TYPES.has(mimeType)) {
    return Response.json({ error: "This audio format is not supported. Try recording again in your browser." }, { status: 415 });
  }

  try {
    const client = sarvamClient();
    const response = await client.speechToText.transcribe({
      file: new File([file], file.name, { type: mimeType }),
      model: "saaras:v4",
      mode: "transcribe",
      language_code: "unknown",
    });
    const transcript = response.transcript?.trim();
    if (!transcript) return Response.json({ error: "No speech was recognized. Try again in a quieter place." }, { status: 422 });

    return Response.json({ transcript, languageCode: response.language_code ?? "unknown" });
  } catch (error) {
    return Response.json({ error: sarvamErrorMessage(error) }, { status: 502 });
  }
}
