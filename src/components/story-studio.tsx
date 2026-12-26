"use client";

/* eslint-disable @next/next/no-img-element -- memory thumbnails use the authenticated media route. */
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookHeart, FileText, Film, Heart, Image as ImageIcon, Mic2, Sparkles, Sprout, WandSparkles } from "lucide-react";

import { AiAssistedTextarea } from "@/components/ai-assisted-textarea";
import { DEFAULT_STORY_THEME_ID, STORY_THEMES, STORY_THEME_IDS, type StoryThemeId } from "@/lib/story-themes";

type MemoryOption = {
  id: string;
  type: string;
  title: string;
  body: string;
  capturedAt: string;
  hasMedia: boolean;
};

type StoryStudioProps = {
  childId: string;
  childName: string;
  memories: MemoryOption[];
};

function memoryIcon(type: string) {
  if (type === "photo") return <ImageIcon aria-hidden="true" size={17} />;
  if (type === "video") return <Film aria-hidden="true" size={17} />;
  if (type === "voice") return <Mic2 aria-hidden="true" size={17} />;
  return <FileText aria-hidden="true" size={17} />;
}

export function StoryStudio({ childId, childName, memories }: StoryStudioProps) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [theme, setTheme] = useState<StoryThemeId>(DEFAULT_STORY_THEME_ID);
  const [direction, setDirection] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const selectedTheme = STORY_THEMES[theme];
  const previewMemory = memories.find((memory) => selectedIds.includes(memory.id) && memory.type === "photo" && memory.hasMedia);
  const themeIcons = {
    "magical-adventure": WandSparkles,
    "growing-up": Sprout,
    "family-love": Heart,
    "everyday-wonders": Sparkles,
  } satisfies Record<StoryThemeId, typeof WandSparkles>;

  function toggleMemory(id: string) {
    setError("");
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 8) {
        setError("Choose up to eight memories for one story.");
        return current;
      }
      return [...current, id];
    });
  }

  async function createStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedIds.length === 0 || loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ai/stories/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId, memoryIds: selectedIds, prompt: direction, theme }),
      });
      const data: unknown = await response.json();
      if (!response.ok || !data || typeof data !== "object" || !("storyId" in data) || typeof data.storyId !== "string") {
        const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error
          : "The story draft could not be created.";
        throw new Error(message);
      }
      router.push(`/stories/${data.storyId}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The story draft could not be created.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="story-studio" onSubmit={createStory}>
      <header className="story-studio-heading">
        <div><span className="story-studio-mark"><Sparkles aria-hidden="true" size={17} /></span><div><p>Make a birthday keepsake</p><h2>A story for {childName}.</h2></div></div>
        <span className="story-ai-label">Sarvam 105B · draft only</span>
      </header>
      <p className="story-studio-intro">Choose a few approved memories. Little Chapters will connect their details into one gentle story for you to review.</p>

      {memories.length === 0 ? (
        <div className="story-no-memories"><p>No approved memories yet. Add a photo, video, voice note or written moment first.</p><Link className="button button-secondary" href={`/memories/new?childId=${childId}`}>Add a memory</Link></div>
      ) : (
        <>
          <section aria-labelledby="story-theme-heading" className="story-theme-section">
            <header className="story-memory-heading"><h3 id="story-theme-heading">Choose a story style</h3><span>Sets the tone, not the facts</span></header>
            <div className="story-theme-grid">
              {STORY_THEME_IDS.map((themeId) => {
                const option = STORY_THEMES[themeId];
                const Icon = themeIcons[themeId];
                return (
                  <button
                    aria-pressed={theme === themeId}
                    className={`story-theme-option${theme === themeId ? " story-theme-option-selected" : ""}`}
                    key={themeId}
                    onClick={() => setTheme(themeId)}
                    type="button"
                  >
                    <span className="story-theme-icon"><Icon aria-hidden="true" size={17} /></span>
                    <span><strong>{option.label}</strong><small>{option.description}</small></span>
                  </button>
                );
              })}
            </div>
          </section>
          <aside aria-label="Live story cover preview" className={`story-cover-preview story-cover-preview-${theme}`}>
            <div className="story-cover-art">
              {previewMemory ? <img src={`/api/media/${previewMemory.id}`} alt="" /> : <BookHeart aria-hidden="true" size={38} />}
              <span className="story-cover-art-overlay" />
              <div><small>{childName}&apos;s keepsake</small><strong>{selectedTheme.coverTitle}</strong></div>
            </div>
            <p><Sparkles aria-hidden="true" size={15} />{selectedTheme.label}<span>{selectedIds.length} {selectedIds.length === 1 ? "memory" : "memories"} selected</span></p>
          </aside>
          <div className="story-memory-heading"><h3>Choose memories</h3><span>{selectedIds.length} of 8 selected</span></div>
          <div className="story-memory-grid">
            {memories.map((memory) => {
              const selected = selectedIds.includes(memory.id);
              return (
                <label className={`story-memory-option${selected ? " story-memory-option-selected" : ""}`} key={memory.id}>
                  <input type="checkbox" checked={selected} onChange={() => toggleMemory(memory.id)} aria-label={`Include ${memory.title}`} />
                  {memory.type === "photo" && memory.hasMedia ? (
                    <img className="story-memory-thumbnail" src={`/api/media/${memory.id}`} alt="" loading="lazy" />
                  ) : (
                    <span className={`story-memory-type story-memory-type-${memory.type}`}>{memoryIcon(memory.type)}<small>{memory.type}</small></span>
                  )}
                  <span className="story-memory-copy"><strong>{memory.title}</strong><small>{new Date(memory.capturedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} · {memory.type}</small></span>
                </label>
              );
            })}
          </div>
          <label className="story-direction-label" htmlFor="story-direction">A little direction <span>Optional</span></label>
          <AiAssistedTextarea context="story" field="direction" voiceInput id="story-direction" name="direction" className="story-direction" value={direction} onValueChange={setDirection} maxLength={240} rows={3} placeholder="A theme, tone or detail to emphasize" />
          <p className="story-review-reminder">AI drafts can get details wrong. You will be able to edit and approve the story before any narration is made.</p>
          {error ? <p className="form-alert" role="alert">{error}</p> : null}
          <button className="button button-primary story-create-button" type="submit" disabled={loading || selectedIds.length === 0}>
            <Sparkles aria-hidden="true" size={17} />{loading ? "Writing your draft..." : "Create story draft"}
          </button>
        </>
      )}
    </form>
  );
}
