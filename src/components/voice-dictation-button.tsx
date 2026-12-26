"use client";

import { Mic } from "lucide-react";

import { useVoiceAssistant } from "@/components/voice-assistant-context";

type VoiceDictationButtonProps = {
  onTranscript: (transcript: string) => void;
  disabled?: boolean;
  iconOnly?: boolean;
  ariaLabel?: string;
  className?: string;
};

export function VoiceDictationButton({
  onTranscript,
  disabled = false,
  iconOnly = false,
  ariaLabel = "Speak in this field",
  className,
}: VoiceDictationButtonProps) {
  const voiceAssistant = useVoiceAssistant();
  return (
    <button
      aria-label={ariaLabel}
      className={className ?? "voice-dictation-button"}
      disabled={disabled || !voiceAssistant || voiceAssistant.isOpen}
      onClick={() => voiceAssistant?.openVoiceAssistant(onTranscript)}
      title={ariaLabel}
      type="button"
    >
      <Mic aria-hidden="true" size={15} />
      {iconOnly ? <span className="sr-only">{ariaLabel}</span> : "Speak"}
    </button>
  );
}
