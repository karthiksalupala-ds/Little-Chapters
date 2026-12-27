"use client";

/* eslint-disable @next/next/no-img-element -- source photos come from private authenticated media routes. */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Film, Save } from "lucide-react";
import { useRouter } from "next/navigation";

import { deleteUnattachedPrivateMedia, uploadPrivateMedia } from "@/lib/blob-upload";
import { mediaExtension } from "@/lib/media-rules";

type StoryPhoto = { id: string; title: string };

type StoryVideoMakerProps = {
  storyId: string;
  childId: string;
  userId: string;
  storageMode: "local" | "vercel-blob";
  childName: string;
  title: string;
  body: string;
  photos: StoryPhoto[];
  hasNarration: boolean;
};

const VIDEO_WIDTH = 1280;
const VIDEO_HEIGHT = 720;

function loadPhoto(id: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("One of the source photos could not be loaded. Check your connection and try again."));
    image.src = `/api/media/${encodeURIComponent(id)}`;
  });
}

function splitCaptions(body: string, count: number) {
  const sentences = body.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((part) => part.trim()).filter(Boolean) ?? [];
  if (sentences.length < count) {
    const words = body.trim().split(/\s+/);
    return Array.from({ length: count }, (_, index) => {
      const start = Math.floor(index * words.length / count);
      const end = Math.max(start + 1, Math.floor((index + 1) * words.length / count));
      return words.slice(start, end).join(" ");
    });
  }
  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor(index * sentences.length / count);
    const end = Math.max(start + 1, Math.floor((index + 1) * sentences.length / count));
    return sentences.slice(start, end).join(" ") || body.trim();
  });
}

function drawCaption(context: CanvasRenderingContext2D, text: string) {
  const maxWidth = VIDEO_WIDTH - 132;
  const maxLines = 3;
  context.font = "500 31px Georgia, serif";
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && text.split(/\s+/).length > lines.join(" ").split(/\s+/).length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:!?]?$/, "")}...`;
  }

  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = "#fffaf0";
  lines.forEach((captionLine, index) => context.fillText(captionLine, 66, VIDEO_HEIGHT - 112 + index * 43));
}

async function createStoryVideo(
  canvas: HTMLCanvasElement,
  photos: StoryPhoto[],
  title: string,
  childName: string,
  body: string,
  narrationUrl: string | null,
  onProgress: (progress: number) => void,
) {
  if (document.visibilityState !== "visible") {
    throw new Error("Keep this page in the foreground while the video is being created.");
  }
  const maybeContext = canvas.getContext("2d");
  if (!maybeContext) throw new Error("This browser could not prepare the video. Try a recent version of Chrome, Edge, or Firefox.");
  const drawingContext: CanvasRenderingContext2D = maybeContext;
  if (!canvas.captureStream || typeof MediaRecorder === "undefined") {
    throw new Error("Video export is not supported in this browser. Try a recent version of Chrome, Edge, or Firefox.");
  }

  const images = await Promise.all(photos.map((photo) => loadPhoto(photo.id)));
  const captions = splitCaptions(body, images.length);
  let audioContext: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  let audioDestination: MediaStreamAudioDestinationNode | null = null;
  let audioDuration = 0;

  if (narrationUrl) {
    try {
      const response = await fetch(narrationUrl);
      if (!response.ok) throw new Error("The saved narration could not be loaded. Try generating the video without narration.");
      audioContext = new AudioContext();
      const audioBuffer = await audioContext.decodeAudioData(await response.arrayBuffer());
      audioDuration = audioBuffer.duration;
      audioDestination = audioContext.createMediaStreamDestination();
      audioSource = audioContext.createBufferSource();
      audioSource.buffer = audioBuffer;
      audioSource.connect(audioDestination);
      await audioContext.resume();
    } catch (caught) {
      await audioContext?.close();
      throw caught instanceof Error ? caught : new Error("The saved narration could not be loaded. Try generating the video without narration.");
    }
  }

  if (document.visibilityState !== "visible") {
    await audioContext?.close();
    throw new Error("Keep this page in the foreground while the video is being created.");
  }

  const duration = Math.max(audioDuration, images.length * 5);
  const canvasStream = canvas.captureStream(24);
  const stream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...(audioDestination?.stream.getAudioTracks() ?? []),
  ]);
  const formats = narrationUrl
    ? ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus"]
    : ["video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm"];
  const preview = document.createElement("video");
  const mimeType = formats.find((format) => MediaRecorder.isTypeSupported(format) && preview.canPlayType(format) !== "");
  if (!mimeType) {
    stream.getTracks().forEach((track) => track.stop());
    await audioContext?.close();
    throw new Error(narrationUrl
      ? "This browser cannot preview a narrated WebM. Turn off narration or use a recent version of Chrome, Edge, or Firefox."
      : "This browser cannot export a playable WebM video. Try a recent version of Chrome, Edge, or Firefox.");
  }
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType });
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    await audioContext?.close();
    throw new Error("This browser could not encode the video. Try a recent version of Chrome, Edge, or Firefox.");
  }

  const chunks: Blob[] = [];
  return new Promise<Blob>((resolve, reject) => {
    let animationFrame = 0;
    let lastProgress = -1;
    let settled = false;
    const startTime = performance.now();
    const cleanup = () => {
      cancelAnimationFrame(animationFrame);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stream.getTracks().forEach((track) => track.stop());
      if (audioContext?.state !== "closed") void audioContext?.close();
    };
    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") return;
      if (recorder.state !== "inactive") recorder.stop();
      fail("The video was paused because this page moved to the background. Keep it visible and try again.");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => {
      if (recorder.state !== "inactive") recorder.stop();
      fail("The video recording was interrupted. Please try again.");
    };
    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      if (!blob.size) reject(new Error("The browser created an empty video. Please try again."));
      else resolve(blob);
    };

    try {
      recorder.start();
      audioSource?.start(0);
    } catch {
      if (recorder.state !== "inactive") recorder.stop();
      fail("The video could not start. Please try again.");
      return;
    }

    function render(now: number) {
      if (settled) return;
      const elapsed = Math.min((now - startTime) / 1000, duration);
      const photoIndex = Math.min(Math.floor(elapsed / duration * images.length), images.length - 1);
      const sceneProgress = (elapsed / duration * images.length) - photoIndex;
      const image = images[photoIndex];
      const zoom = 1.04 + sceneProgress * 0.08;
      const scale = Math.max(VIDEO_WIDTH / image.width, VIDEO_HEIGHT / image.height) * zoom;
      const imageWidth = image.width * scale;
      const imageHeight = image.height * scale;
      const driftX = Math.sin(sceneProgress * Math.PI) * 18;
      const driftY = Math.cos(sceneProgress * Math.PI) * 12;
      const alpha = Math.min(1, sceneProgress * 7, (1 - sceneProgress) * 7);

      drawingContext.fillStyle = "#233b30";
      drawingContext.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
      drawingContext.globalAlpha = Math.max(0.15, alpha);
      drawingContext.drawImage(image, (VIDEO_WIDTH - imageWidth) / 2 + driftX, (VIDEO_HEIGHT - imageHeight) / 2 + driftY, imageWidth, imageHeight);
      drawingContext.globalAlpha = 1;

      const shade = drawingContext.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
      shade.addColorStop(0, "rgba(14, 27, 22, 0.48)");
      shade.addColorStop(0.42, "rgba(14, 27, 22, 0)");
      shade.addColorStop(1, "rgba(14, 27, 22, 0.82)");
      drawingContext.fillStyle = shade;
      drawingContext.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

      drawingContext.textAlign = "left";
      drawingContext.textBaseline = "top";
      drawingContext.fillStyle = "rgba(255, 250, 240, 0.88)";
      drawingContext.font = "700 17px Arial, sans-serif";
      drawingContext.fillText(`LITTLE CHAPTERS  ·  ${childName.toLocaleUpperCase()}`, 66, 54);
      drawingContext.fillStyle = "#fffaf0";
      drawingContext.font = "500 43px Georgia, serif";
      drawingContext.fillText(title.slice(0, 42), 66, 88);
      drawCaption(drawingContext, captions[photoIndex]);

      const progress = Math.floor(elapsed / duration * 100);
      if (progress !== lastProgress) {
        lastProgress = progress;
        onProgress(progress);
      }
      if (elapsed >= duration) {
        onProgress(100);
        window.setTimeout(() => {
          if (!settled && recorder.state !== "inactive") recorder.stop();
        }, 200);
      } else {
        animationFrame = requestAnimationFrame(render);
      }
    }

    animationFrame = requestAnimationFrame(render);
  });
}

export function StoryVideoMaker({ storyId, childId, userId, storageMode, childName, title, body, photos, hasNarration }: StoryVideoMakerProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoUrlRef = useRef("");
  const [includeNarration, setIncludeNarration] = useState(hasNarration);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [video, setVideo] = useState<{ blob: Blob; url: string } | null>(null);
  const [savedMemoryId, setSavedMemoryId] = useState("");

  useEffect(() => () => {
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
  }, []);

  async function generate() {
    const canvas = canvasRef.current;
    if (!canvas || loading) return;
    setLoading(true);
    setProgress(0);
    setError("");
    setSavedMemoryId("");
    try {
      const blob = await createStoryVideo(
        canvas,
        photos,
        title,
        childName,
        body,
        includeNarration && hasNarration ? `/api/ai/story-audio/${storyId}` : null,
        setProgress,
      );
      const url = URL.createObjectURL(blob);
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = url;
      setVideo({ blob, url });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The video could not be created. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function saveToTimeline() {
    if (!video || saving) return;
    setSaving(true);
    setError("");
    let uploadedPath: string | null = null;
    let responseReceived = false;
    try {
      const formData = new FormData();
      formData.append("childId", childId);
      formData.append("type", "video");
      formData.append("title", title);
      formData.append("body", body);
      formData.append("capturedAt", new Date().toISOString().slice(0, 10));
      formData.append("tags", "birthday story, story video");
      const file = new File([video.blob], `little-chapters-story-${Date.now()}.webm`, { type: "video/webm" });
      if (storageMode === "vercel-blob") {
        const extension = mediaExtension("video", file.type);
        if (!extension) throw new Error("The generated video format is not supported.");
        const pathname = `users/${userId}/memories/${crypto.randomUUID()}.${extension}`;
        const blob = await uploadPrivateMedia(pathname, file, {
          purpose: "memory",
          childId,
          type: "video",
          mime: file.type,
        });
        formData.set("mediaPath", blob.pathname);
        formData.set("mediaMime", blob.contentType);
        uploadedPath = blob.pathname;
      } else {
        formData.append("media", file);
      }

      const response = await fetch("/api/memories", { method: "POST", body: formData });
      responseReceived = true;
      const result = await response.json().catch(() => null) as { id?: string; error?: string } | null;
      if (!response.ok || !result?.id) throw new Error(result?.error ?? "The video could not be saved to your timeline.");
      setSavedMemoryId(result.id);
      router.refresh();
    } catch (caught) {
      if (uploadedPath && responseReceived) {
        await deleteUnattachedPrivateMedia(uploadedPath).catch((cleanupError: unknown) => {
          console.error("Could not clean up an unsaved story video.", cleanupError);
        });
      }
      setError(caught instanceof Error ? caught.message : "The video could not be saved to your timeline.");
    } finally {
      setSaving(false);
    }
  }

  if (photos.length === 0) {
    return (
      <section className="story-video-maker" aria-labelledby="story-video-heading">
        <header><span className="story-video-icon"><Film aria-hidden="true" size={18} /></span><div><h2 id="story-video-heading">Make a photo video</h2><p>Add photo memories to this story to create a moving keepsake.</p></div></header>
        <p className="story-video-empty">This story has no photo memories to use yet. Create a new story with approved photos to make a video.</p>
      </section>
    );
  }

  return (
    <section className="story-video-maker" aria-labelledby="story-video-heading">
      <header><span className="story-video-icon"><Film aria-hidden="true" size={18} /></span><div><h2 id="story-video-heading">Make a photo video</h2><p>{photos.length} private photo{photos.length === 1 ? "" : "s"} · animated with your approved story.</p></div></header>
      {hasNarration ? (
        <label className="story-video-narration-toggle">
          <input type="checkbox" checked={includeNarration} onChange={(event) => setIncludeNarration(event.target.checked)} disabled={loading} />
          <span>Include the saved AI narration</span>
        </label>
      ) : <p className="story-video-hint">Create narration above first if you want a voice track. You can make a photo video without narration now.</p>}
      <p className="story-video-hint">Keep this page open in the foreground while the video is being created.</p>
      <div className="story-video-photo-strip" aria-label="Photos included in this video">
        {photos.map((photo) => <img key={photo.id} src={`/api/media/${encodeURIComponent(photo.id)}`} alt="" loading="lazy" title={photo.title} />)}
      </div>
      <button className="button button-primary story-video-create" type="button" onClick={() => void generate()} disabled={loading}>
        <Film aria-hidden="true" size={16} />{loading ? `Creating video · ${progress}%` : video ? "Create video again" : includeNarration && hasNarration ? "Create narrated video" : "Create photo video"}
      </button>
      {error ? <p className="form-alert" role="alert">{error}</p> : null}
      {video ? (
        <div className="story-video-result">
          <video src={video.url} controls playsInline preload="metadata" aria-label={`${title} video`} />
          <div className="story-video-actions">
            <a className="button button-secondary" href={video.url} download={`little-chapters-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "story"}.webm`}><Download aria-hidden="true" size={16} />Download video</a>
            <button className="button button-primary" type="button" onClick={() => void saveToTimeline()} disabled={saving || Boolean(savedMemoryId)}><Save aria-hidden="true" size={16} />{saving ? "Saving..." : savedMemoryId ? "Saved to timeline" : "Save to timeline"}</button>
          </div>
          {savedMemoryId ? <p className="story-video-saved" role="status">Your video is in the private timeline: <Link href={`/memories/${savedMemoryId}`}>view it</Link>.</p> : null}
        </div>
      ) : null}
      <canvas ref={canvasRef} className="story-video-render-canvas" width={VIDEO_WIDTH} height={VIDEO_HEIGHT} aria-hidden="true" />
    </section>
  );
}
