"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";

import { STORY_VOICE_OPTIONS, isStoryNarrationSpeaker, type StoryNarrationSpeaker } from "@/lib/story-voices";

type StoryReviewProps = {
  story: {
    id: string;
    title: string;
    body: string;
    draftStatus: string;
    narrationStatus: string;
    narrationSpeaker: StoryNarrationSpeaker;
    hasAudio: boolean;
  };
};

export function StoryReview({ story }: StoryReviewProps) {
  const isApprovedInitially = story.draftStatus === "approved";
  const [title, setTitle] = useState(story.title);
  const [body, setBody] = useState(story.body);
  const [approved, setApproved] = useState(isApprovedInitially);
  const [narrationReady, setNarrationReady] = useState(story.hasAudio);
  const [speaker, setSpeaker] = useState(story.narrationSpeaker);
  const [savedSpeaker, setSavedSpeaker] = useState(story.narrationSpeaker);
  const [audioVersion, setAudioVersion] = useState("");
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  async function submit(endpoint: string, payload?: object) {
    setLoading(endpoint);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        ...(payload ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        } : {}),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error
          : "The request could not be completed.";
        throw new Error(message);
      }
      return data;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The request could not be completed.");
      return null;
    } finally {
      setLoading("");
    }
  }

  async function approve() {
    const result = await submit(`/api/ai/story/${story.id}/approve`, { title, body });
    if (result) setApproved(true);
  }

  async function narrate() {
    const result = await submit(`/api/ai/narrate/${story.id}`, { speaker });
    if (result) {
      setNarrationReady(true);
      setSavedSpeaker(speaker);
      setAudioVersion(Date.now().toString());
    }
  }

  return (
    <section className="story-review" aria-labelledby="story-review-heading">
      <header className="story-review-heading"><div><p className="eyebrow">{approved ? "Parent approved" : "Draft · review required"}</p><h2 id="story-review-heading">{approved ? "Your story." : "Read it, shape it, make it yours."}</h2></div></header>
      <label className="story-review-label" htmlFor="story-title">Story title</label>
      <input id="story-title" className="story-title-input" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} disabled={approved} />
      <label className="story-review-label" htmlFor="story-body">Story</label>
      <textarea id="story-body" className="story-body-editor" value={body} onChange={(event) => setBody(event.target.value)} maxLength={2400} disabled={approved} />
      <div className="story-review-footer"><span>{body.length} / 2,400 characters</span>{!approved ? <span>Only your approval enables narration.</span> : <span>Approved on your behalf.</span>}</div>
      {error ? <p className="form-alert" role="alert">{error}</p> : null}
      {!approved ? (
        <div className="story-review-actions">
          <button className="button button-primary" type="button" onClick={approve} disabled={loading !== "" || !title.trim() || !body.trim()}>
            {loading === `/api/ai/story/${story.id}/approve` ? "Approving..." : "Approve story"}
          </button>
        </div>
      ) : null}
      {approved ? (
        <div className="story-narration-controls">
          <label className="story-review-label" htmlFor="narration-speaker">Narration voice</label>
          <select
            id="narration-speaker"
            className="story-voice-select"
            value={speaker}
            onChange={(event) => {
              if (isStoryNarrationSpeaker(event.target.value)) setSpeaker(event.target.value);
            }}
            disabled={loading !== ""}
          >
            {STORY_VOICE_OPTIONS.map((voice) => <option key={voice.speaker} value={voice.speaker}>{voice.label}</option>)}
          </select>
          <p>Try different voices by generating the narration again.</p>
          <div className="story-review-actions">
            <button className="button button-primary" type="button" onClick={narrate} disabled={loading !== ""}>
              <Volume2 aria-hidden="true" size={16} />
              {loading === `/api/ai/narrate/${story.id}`
                ? "Creating narration..."
                : narrationReady
                  ? speaker !== savedSpeaker ? "Generate with selected voice" : "Regenerate narration"
                  : story.narrationStatus === "failed" ? "Retry narration" : "Create narration"}
            </button>
          </div>
          {narrationReady ? <audio key={audioVersion} className="story-audio-player" src={`/api/ai/story-audio/${story.id}${audioVersion ? `?v=${audioVersion}` : ""}`} controls preload="metadata" /> : null}
        </div>
      ) : null}
    </section>
  );
}
