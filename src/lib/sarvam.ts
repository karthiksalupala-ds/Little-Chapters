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

export function sarvamChatText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part && typeof part.text === "string") return part.text;
        return "";
      })
      .filter(Boolean)
      .join("");
  }
  if (content && typeof content === "object" && "text" in content && typeof content.text === "string") {
    return content.text.trim();
  }
  return "";
}
