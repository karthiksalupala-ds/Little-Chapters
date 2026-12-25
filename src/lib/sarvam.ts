import "server-only";

import { SarvamAIClient } from "sarvamai";

export function sarvamClient() {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY;
  if (!apiSubscriptionKey) throw new Error("SARVAM_API_KEY is not configured.");
  return new SarvamAIClient({ apiSubscriptionKey });
}

export function sarvamErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "The Sarvam service is temporarily unavailable.";
}
