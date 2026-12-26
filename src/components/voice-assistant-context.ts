"use client";

import { createContext, useContext } from "react";

export type VoiceAssistantContextValue = {
  openVoiceAssistant: (onTranscript?: (transcript: string) => void) => void;
  isOpen: boolean;
};

export const VoiceAssistantContext = createContext<VoiceAssistantContextValue | null>(null);

export function useVoiceAssistant() {
  return useContext(VoiceAssistantContext);
}
