"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Sparkles } from "lucide-react";

import { VoiceDictationButton } from "@/components/voice-dictation-button";

export type NoteContext = "memory" | "profile" | "milestone" | "story";
export type MemoryType = "photo" | "video" | "voice" | "written";
export type AssistField = "note" | "title" | "tags" | "category" | "direction" | "storyTitle" | "storyBody";

type AiAssistedFieldProps = {
  context: NoteContext;
  field?: AssistField;
  id: string;
  name: string;
  className: string;
  placeholder?: string;
  maxLength: number;
  minLength?: number;
  required?: boolean;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  subjectFieldId?: string;
  memoryType?: MemoryType;
  disabled?: boolean;
  rows?: number;
  autoComplete?: string;
  ariaLabel?: string;
  aiAssist?: boolean;
  voiceInput?: boolean;
  multiline: boolean;
};

type AiAssistedTextareaProps = Omit<AiAssistedFieldProps, "multiline">;

const helperLabels: Record<NoteContext, string> = {
  memory: "Help me write this note",
  profile: "Help describe this child",
  milestone: "Help me add a note",
  story: "Help refine this story",
};

const fieldLabels: Partial<Record<AssistField, string>> = {
  title: "Suggest a title",
  tags: "Suggest tags",
  category: "Suggest a category",
  direction: "Help shape this story",
  storyTitle: "Suggest a story title",
  storyBody: "Help refine the story",
};

export function AiAssistedTextarea({ ...props }: AiAssistedTextareaProps) {
  return <AiAssistedField {...props} multiline />;
}

export function AiAssistedInput({ ...props }: AiAssistedTextareaProps) {
  return <AiAssistedField {...props} multiline={false} />;
}

export function VoiceDictatedInput({ ...props }: AiAssistedTextareaProps) {
  return <AiAssistedField {...props} aiAssist={false} voiceInput multiline={false} />;
}

function AiAssistedField({
  context,
  field = "note",
  id,
  name,
  className,
  placeholder,
  maxLength,
  minLength,
  required = false,
  defaultValue,
  value,
  onValueChange,
  subjectFieldId,
  memoryType,
  disabled = false,
  rows = 5,
  autoComplete,
  ariaLabel,
  aiAssist = true,
  voiceInput = false,
  multiline,
}: AiAssistedFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{
    context: NoteContext;
    field: AssistField;
    memoryType?: MemoryType;
    suggestion: string;
    error: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const resultMatches = result?.context === context && result.field === field && result.memoryType === memoryType;
  const suggestion = resultMatches ? result.suggestion : "";
  const error = resultMatches ? result.error : "";
  const helperLabel = fieldLabels[field] ?? helperLabels[context];

  function currentElement() {
    return multiline ? textareaRef.current : inputRef.current;
  }

  async function requestSuggestion() {
    const note = currentElement()?.value.trim() ?? "";
    const subjectElement = subjectFieldId ? document.getElementById(subjectFieldId) : null;
    const subject = subjectElement instanceof HTMLInputElement || subjectElement instanceof HTMLTextAreaElement
      ? subjectElement.value.trim()
      : "";
    const requestNote = field === "storyTitle" && subject ? subject : note;
    const requestTitle = field === "storyTitle" ? note : subject;
    setLoading(true);
    setResult({ context, field, memoryType, suggestion: "", error: "" });

    try {
      const response = await fetch("/api/ai/assist-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context,
          field,
          title: requestTitle,
          note: requestNote,
          ...(memoryType ? { type: memoryType } : {}),
        }),
      });
      const result = await response.json().catch(() => ({})) as { suggestion?: string; error?: string };
      if (!response.ok || !result.suggestion) throw new Error(result.error ?? "The writing helper could not make a suggestion.");
      setResult({ context, field, memoryType, suggestion: result.suggestion, error: "" });
    } catch (caught) {
      setResult({
        context,
        field,
        memoryType,
        suggestion: "",
        error: caught instanceof Error ? caught.message : "The writing helper could not make a suggestion.",
      });
    } finally {
      setLoading(false);
    }
  }

  function applyTranscript(transcript: string) {
    const element = currentElement();
    if (!element) return;
    const start = element.selectionStart ?? element.value.length;
    const end = element.selectionEnd ?? start;
    const before = element.value.slice(0, start);
    const after = element.value.slice(end);
    const separatorBefore = before && !/\s$/.test(before) ? " " : "";
    const separatorAfter = after && !/^\s/.test(after) ? " " : "";
    const insertion = `${separatorBefore}${transcript}${separatorAfter}`;
    element.setRangeText(insertion, start, end, "end");
    onValueChange?.(element.value);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(element.selectionStart, element.selectionStart);
    });
  }

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    onValueChange?.(event.target.value);
  }

  return (
    <div className="ai-assisted-field">
      <div className={`ai-assisted-control${voiceInput ? " ai-assisted-control-voice" : ""}`}>
        {multiline ? (
          <textarea
            ref={textareaRef}
            className={className}
            id={id}
            name={name}
            maxLength={maxLength}
            minLength={minLength}
            required={required}
            defaultValue={value === undefined ? defaultValue : undefined}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            rows={rows}
            autoComplete={autoComplete}
            aria-label={ariaLabel}
            disabled={disabled}
          />
        ) : (
          <input
            ref={inputRef}
            className={className}
            id={id}
            name={name}
            type="text"
            maxLength={maxLength}
            minLength={minLength}
            required={required}
            defaultValue={value === undefined ? defaultValue : undefined}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            autoComplete={autoComplete}
            aria-label={ariaLabel}
            disabled={disabled}
          />
        )}
        {voiceInput ? (
          <VoiceDictationButton
            ariaLabel="Speak into this field"
            className="voice-dictation-button voice-dictation-field"
            iconOnly
            onTranscript={applyTranscript}
            disabled={disabled}
          />
        ) : null}
      </div>
      <div className="memory-ai-helper">
        {aiAssist ? (
          <button className="memory-ai-button" type="button" disabled={loading || disabled} onClick={() => void requestSuggestion()}>
            <Sparkles aria-hidden="true" size={16} />{loading ? "Finding the words..." : helperLabel}
          </button>
        ) : null}
        <span>{aiAssist ? "Sent to Sarvam AI · nothing changes until you choose" : "Voice transcription is sent to Sarvam AI."}</span>
      </div>
      {error ? <p className="memory-ai-error" role="alert">{error}</p> : null}
      {suggestion ? (
        <section className="memory-ai-suggestion" aria-label="AI writing suggestion">
          <p>{suggestion}</p>
          <div>
            <button className="button button-primary" type="button" onClick={() => {
              const element = currentElement();
              if (element) {
                element.value = suggestion;
                onValueChange?.(suggestion);
              }
              setResult(null);
            }}>Use this wording</button>
            <button className="button button-secondary" type="button" onClick={() => setResult(null)}>Keep my note</button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
