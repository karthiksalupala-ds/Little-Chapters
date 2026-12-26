"use client";

import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";

type NoteContext = "memory" | "profile" | "milestone";
type MemoryType = "photo" | "video" | "voice" | "written";

type AiAssistedTextareaProps = {
  context: NoteContext;
  id: string;
  name: string;
  className: string;
  placeholder?: string;
  maxLength: number;
  required?: boolean;
  defaultValue?: string;
  subjectFieldId?: string;
  memoryType?: MemoryType;
  disabled?: boolean;
};

const helperLabels: Record<NoteContext, string> = {
  memory: "Help me write this note",
  profile: "Help describe this child",
  milestone: "Help me add a note",
};

export function AiAssistedTextarea({
  context,
  id,
  name,
  className,
  placeholder,
  maxLength,
  required = false,
  defaultValue,
  subjectFieldId,
  memoryType,
  disabled = false,
}: AiAssistedTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [result, setResult] = useState<{
    context: NoteContext;
    memoryType?: MemoryType;
    suggestion: string;
    error: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const resultMatches = result?.context === context && result.memoryType === memoryType;
  const suggestion = resultMatches ? result.suggestion : "";
  const error = resultMatches ? result.error : "";

  async function requestSuggestion() {
    const note = textareaRef.current?.value.trim() ?? "";
    const subjectElement = subjectFieldId ? document.getElementById(subjectFieldId) : null;
    const subject = subjectElement instanceof HTMLInputElement || subjectElement instanceof HTMLTextAreaElement
      ? subjectElement.value.trim()
      : "";
    setLoading(true);
    setResult({ context, memoryType, suggestion: "", error: "" });

    try {
      const response = await fetch("/api/ai/assist-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context, title: subject, note, ...(memoryType ? { type: memoryType } : {}) }),
      });
      const result = await response.json().catch(() => ({})) as { suggestion?: string; error?: string };
      if (!response.ok || !result.suggestion) throw new Error(result.error ?? "The writing helper could not make a suggestion.");
      setResult({ context, memoryType, suggestion: result.suggestion, error: "" });
    } catch (caught) {
      setResult({
        context,
        memoryType,
        suggestion: "",
        error: caught instanceof Error ? caught.message : "The writing helper could not make a suggestion.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <textarea ref={textareaRef} className={className} id={id} name={name} maxLength={maxLength} required={required} defaultValue={defaultValue} placeholder={placeholder} />
      <div className="memory-ai-helper">
        <button className="memory-ai-button" type="button" disabled={loading || disabled} onClick={() => void requestSuggestion()}>
          <Sparkles aria-hidden="true" size={16} />{loading ? "Finding the words..." : helperLabels[context]}
        </button>
        <span>Sent to Sarvam AI · nothing changes until you choose</span>
      </div>
      {error ? <p className="memory-ai-error" role="alert">{error}</p> : null}
      {suggestion ? (
        <section className="memory-ai-suggestion" aria-label="AI writing suggestion">
          <p>{suggestion}</p>
          <div>
            <button className="button button-primary" type="button" onClick={() => {
              if (textareaRef.current) textareaRef.current.value = suggestion;
              setResult(null);
            }}>Use this wording</button>
            <button className="button button-secondary" type="button" onClick={() => setResult(null)}>Keep my note</button>
          </div>
        </section>
      ) : null}
    </>
  );
}
