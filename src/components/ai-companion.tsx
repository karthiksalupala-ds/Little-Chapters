"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, BookOpen, MessageCircle, Sparkles, Trash2, X } from "lucide-react";

import { VoiceDictationButton } from "@/components/voice-dictation-button";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const starterPrompts = [
  "Help me capture a little moment",
  "What details should I remember?",
];

export function AiCompanion() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isThinking, open]);

  function choosePrompt(prompt: string) {
    setInput(prompt);
    inputRef.current?.focus();
  }

  function insertTranscript(transcript: string) {
    const element = inputRef.current;
    if (!element) return;
    const start = element.selectionStart ?? element.value.length;
    const end = element.selectionEnd ?? start;
    const before = element.value.slice(0, start);
    const after = element.value.slice(end);
    const separatorBefore = before && !/\s$/.test(before) ? " " : "";
    const separatorAfter = after && !/^\s/.test(after) ? " " : "";
    const insertion = `${separatorBefore}${transcript}${separatorAfter}`;
    setInput(`${before}${insertion}${after}`);
    const cursor = before.length + insertion.length;
    requestAnimationFrame(() => {
      element.setSelectionRange(cursor, cursor);
      element.focus();
    });
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || isThinking) return;

    const nextMessages = [...messages, { role: "user" as const, content }].slice(-10);
    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsThinking(true);

    try {
      const response = await fetch("/api/ai/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const result = await response.json().catch(() => null) as { reply?: string; error?: string } | null;
      if (!response.ok || !result?.reply) throw new Error(result?.error ?? "The companion could not reply. Please try again.");
      const assistantMessage: ChatMessage = { role: "assistant", content: result.reply };
      setMessages((current) => [...current, assistantMessage].slice(-10));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The companion could not reply. Please try again.");
    } finally {
      setIsThinking(false);
    }
  }

  return (
    <div className="ai-companion">
      {open ? (
        <section className="ai-companion-panel" aria-label="Little Chapters AI companion">
          <header className="ai-companion-header">
            <span className={`ai-companion-orb${isThinking ? " ai-companion-orb-thinking" : ""}`} aria-hidden="true"><Sparkles size={19} /></span>
            <div><strong>Little Chapters</strong><span>Your memory companion</span></div>
            <div className="ai-companion-header-actions">
              <button className="ai-companion-icon-button" type="button" aria-label="Clear conversation" disabled={!messages.length || isThinking} onClick={() => { setMessages([]); setError(""); }}><Trash2 size={17} /></button>
              <button className="ai-companion-icon-button" type="button" aria-label="Close chat" onClick={() => setOpen(false)}><X size={19} /></button>
            </div>
          </header>
          <div className="ai-companion-messages" aria-live="polite" aria-relevant="additions text">
            {!messages.length ? (
              <div className="ai-companion-welcome">
                <span className="ai-companion-welcome-icon"><BookOpen aria-hidden="true" size={22} /><Sparkles aria-hidden="true" size={13} /></span>
                <h2>A little help remembering?</h2>
                <p>Ask for note-writing ideas, memory prompts, or help using Little Chapters.</p>
                <div className="ai-companion-starters">
                  {starterPrompts.map((prompt) => <button type="button" key={prompt} onClick={() => choosePrompt(prompt)}>{prompt}</button>)}
                </div>
              </div>
            ) : messages.map((message, index) => (
              <p className={`ai-companion-message ai-companion-message-${message.role}`} key={`${message.role}-${index}`}>{message.content}</p>
            ))}
            {isThinking ? (
              <div className="ai-companion-thinking" role="status" aria-label="Little Chapters AI is thinking">
                <span className="ai-companion-orb ai-companion-orb-thinking" aria-hidden="true"><Sparkles size={15} /></span>
                <span>Thinking<span className="ai-companion-thinking-dots" aria-hidden="true">...</span></span>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>
          {error ? <p className="ai-companion-error" role="alert">{error}</p> : null}
          <form className="ai-companion-compose" onSubmit={(event) => void sendMessage(event)}>
            <label className="sr-only" htmlFor="ai-companion-input">Message Little Chapters</label>
            <input ref={inputRef} id="ai-companion-input" value={input} maxLength={1600} onChange={(event) => setInput(event.target.value)} placeholder="Ask me anything..." disabled={isThinking} />
            <button type="submit" aria-label="Send message" disabled={!input.trim() || isThinking}><ArrowUp aria-hidden="true" size={19} /></button>
          </form>
          <div className="ai-companion-voice">
            <VoiceDictationButton onTranscript={insertTranscript} disabled={isThinking} />
            <span>Speak in a supported language, then review before sending.</span>
          </div>
          <p className="ai-companion-privacy">Sent to Sarvam AI · review suggestions before saving · chat isn&apos;t saved</p>
        </section>
      ) : null}
      <button className={`ai-companion-launcher${open ? " ai-companion-launcher-open" : ""}`} type="button" aria-label={open ? "Close Little Chapters AI chat" : "Open Little Chapters AI chat"} aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        <span className={`ai-companion-orb${isThinking ? " ai-companion-orb-thinking" : ""}`} aria-hidden="true">{open ? <X size={20} /> : <Sparkles size={20} />}</span>
        {!open ? <span>Ask Little Chapters</span> : null}
        {!open ? <MessageCircle className="ai-companion-launcher-mark" aria-hidden="true" size={15} /> : null}
      </button>
    </div>
  );
}
