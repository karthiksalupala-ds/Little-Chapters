"use client";

import { useState } from "react";
import { WandSparkles, Mic2, Volume2 } from "lucide-react";

import { AiAssistedTextarea } from "@/components/ai-assisted-textarea";

type Props = {
  memoryId: string;
  memoryType: string;
  transcript?: string | null;
};

export function SarvamMemoryTools({ memoryId, memoryType, transcript }: Props) {
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [organisedTitle, setOrganisedTitle] = useState("");
  const [organisedTags, setOrganisedTags] = useState<string[]>([]);
  const [transcriptText, setTranscriptText] = useState(transcript ?? "");
  const [storyId, setStoryId] = useState("");
  const [storyBody, setStoryBody] = useState("");
  const [approved, setApproved] = useState(false);
  const [narrationReady, setNarrationReady] = useState(false);

  async function callApi(endpoint: string) {
    setLoading(endpoint);
    setError("");
    try {
      const response = await fetch(endpoint, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The Sarvam request could not be completed.");
      return data;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The Sarvam request could not be completed.");
      return null;
    } finally {
      setLoading("");
    }
  }

  async function transcribe() {
    const data = await callApi(`/api/ai/transcribe/${memoryId}`);
    if (data?.transcript) setTranscriptText(data.transcript);
  }

  async function organise() {
    const data = await callApi(`/api/ai/organize/${memoryId}`);
    if (data) {
      setOrganisedTitle(data.title ?? "");
      setOrganisedTags(Array.isArray(data.tags) ? data.tags : []);
    }
  }

  async function generateStory() {
    const data = await callApi(`/api/ai/draft/${memoryId}`);
    if (data?.storyId) {
      setStoryId(data.storyId);
      setStoryBody(data.body ?? "");
      setApproved(false);
      setNarrationReady(false);
    }
  }

  async function approveStory() {
    if (!storyId) return;
    setLoading("approve");
    setError("");
    try {
      const response = await fetch(`/api/ai/story/${storyId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: storyBody }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The story could not be approved.");
      setApproved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The story could not be approved.");
    } finally {
      setLoading("");
    }
  }

  async function narrate() {
    if (!storyId || !approved) return;
    setLoading("narrate");
    setError("");
    try {
      const response = await fetch(`/api/ai/narrate/${storyId}`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Narration could not be generated.");
      setNarrationReady(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Narration could not be generated.");
    } finally {
      setLoading("");
    }
  }

  async function saveTranscript() {
    setLoading("transcript");
    setError("");
    try {
      const response = await fetch(`/api/ai/transcript/${memoryId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: transcriptText }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The transcript could not be saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The transcript could not be saved.");
    } finally {
      setLoading("");
    }
  }

  return (
    <section className="sarvam-tools" aria-labelledby="sarvam-tools-title">
      <header><p>Little Chapters AI</p><h2 id="sarvam-tools-title">Memory assistance</h2><span>Powered by Sarvam · review before saving</span></header>
      {error ? <p className="form-alert" role="alert">{error}</p> : null}
      <div className="sarvam-action-grid">
        {memoryType === "voice" ? <button type="button" onClick={transcribe} disabled={loading !== ""}><Mic2 aria-hidden="true" size={18} /><span>{loading === `/api/ai/transcribe/${memoryId}` ? "Transcribing..." : "Transcribe voice"}</span><small>Saaras v4</small></button> : null}
        <button type="button" onClick={organise} disabled={loading !== ""}><WandSparkles aria-hidden="true" size={18} /><span>{loading === `/api/ai/organize/${memoryId}` ? "Organising..." : "Suggest title & tags"}</span><small>Sarvam 105B</small></button>
        <button type="button" onClick={generateStory} disabled={loading !== ""}><WandSparkles aria-hidden="true" size={18} /><span>{loading === `/api/ai/draft/${memoryId}` ? "Writing draft..." : "Generate story draft"}</span><small>Sarvam 105B · approval required</small></button>
      </div>
      {transcriptText ? <div className="sarvam-result"><strong>Transcript</strong><AiAssistedTextarea context="memory" id={`transcript-${memoryId}`} name="transcript" className="field-input memory-textarea" value={transcriptText} onValueChange={setTranscriptText} maxLength={10000} ariaLabel="Editable transcript" disabled={loading !== ""} /><button className="button button-secondary sarvam-save-transcript" type="button" onClick={saveTranscript} disabled={loading !== ""}>Save transcript</button></div> : null}
      {organisedTitle ? <div className="sarvam-result"><strong>Suggested title</strong><p>{organisedTitle}</p>{organisedTags.length ? <div className="memory-tags">{organisedTags.map((tag) => <small key={tag}>{tag}</small>)}</div> : null}</div> : null}
      {storyId ? (
        <div className="sarvam-story-draft">
          <strong>Story draft · review before approval</strong>
          <AiAssistedTextarea context="story" field="storyBody" id={`story-body-${memoryId}`} name="storyBody" className="field-input memory-textarea" value={storyBody} onValueChange={(value) => { setStoryBody(value); setApproved(false); setNarrationReady(false); }} maxLength={2400} ariaLabel="Editable story draft" disabled={loading !== "" || approved} />
          <div className="sarvam-story-actions">
            <button className="button button-secondary" type="button" onClick={approveStory} disabled={loading !== "" || !storyBody.trim()}>{approved ? "Approved" : "Approve story"}</button>
            <button className="button button-primary" type="button" onClick={narrate} disabled={!approved || loading !== ""}><Volume2 aria-hidden="true" size={16} />{loading === "narrate" ? "Generating..." : "Narrate with Bulbul"}</button>
          </div>
          {narrationReady ? <audio className="memory-detail-audio" src={`/api/ai/story-audio/${storyId}`} controls preload="metadata" /> : null}
        </div>
      ) : null}
    </section>
  );
}
