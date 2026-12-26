"use client";

import { useRef, useState, type ChangeEvent } from "react";

import { VoiceDictationButton } from "@/components/voice-dictation-button";

type VoiceSearchInputProps = {
  defaultValue: string;
};

export function VoiceSearchInput({ defaultValue }: VoiceSearchInputProps) {
  const [query, setQuery] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  function applyTranscript(transcript: string) {
    const field = inputRef.current;
    if (!field) return;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    const before = field.value.slice(0, start);
    const after = field.value.slice(end);
    const separatorBefore = before && !/\s$/.test(before) ? " " : "";
    const separatorAfter = after && !/^\s/.test(after) ? " " : "";
    const insertion = `${separatorBefore}${transcript}${separatorAfter}`;
    setQuery(`${before}${insertion}${after}`);
    const cursor = before.length + insertion.length;
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(cursor, cursor);
    });
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value);
  }

  return (
    <div className="timeline-search-control">
      <input ref={inputRef} id="q" name="q" type="search" value={query} onChange={handleChange} placeholder="Search memories" />
      <VoiceDictationButton
        ariaLabel="Search memories by voice"
        className="voice-dictation-button voice-dictation-field"
        iconOnly
        onTranscript={applyTranscript}
      />
    </div>
  );
}
