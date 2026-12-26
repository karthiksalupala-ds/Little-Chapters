"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

type MemoryShareActionProps = {
  title: string;
  text: string;
  mediaUrl?: string;
  fileName?: string;
  mediaType?: string;
};

export function MemoryShareAction({ title, text, mediaUrl, fileName, mediaType }: MemoryShareActionProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function shareMemory() {
    if (busy) return;
    setBusy(true);
    setMessage("");

    try {
      if (navigator.share) {
        let files: File[] | undefined;
        if (mediaUrl && fileName) {
          const response = await fetch(mediaUrl);
          if (!response.ok) throw new Error("The private memory media could not be loaded.");
          const blob = await response.blob();
          const file = new File([blob], fileName, { type: mediaType || blob.type });
          if (navigator.canShare?.({ files: [file] })) files = [file];
        }

        await navigator.share({ title, text, ...(files ? { files } : {}) });
        setMessage(files ? "The photo and details were shared using your chosen app." : "The details were shared; this device could not attach the media.");
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setMessage("Memory details copied. This browser cannot attach the photo or recording.");
        return;
      }

      setMessage("Sharing is not supported here. Select and copy the memory details above.");
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setMessage(caught instanceof Error ? caught.message : "The memory could not be shared.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="memory-share-action">
      <button className="button button-primary" disabled={busy} onClick={shareMemory} type="button">
        <Share2 aria-hidden="true" size={17} />{busy ? "Preparing..." : "Share memory"}
      </button>
      <p aria-live="polite" role={message.startsWith("The private") ? "alert" : "status"}>{message || "Choose an app to share. Little Chapters does not create a public link."}</p>
    </div>
  );
}
