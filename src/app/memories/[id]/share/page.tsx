/* eslint-disable @next/next/no-img-element -- private memory media is served through an authenticated dynamic route. */
import Link from "next/link";
import { ArrowLeft, Heart, Image as ImageIcon, LockKeyhole, Mic2, Play } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { MemoryShareAction } from "@/components/memory-share-action";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function MemorySharePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const memory = await prisma.memory.findFirst({
    where: { id, child: { ownerId: user.id } },
    include: { child: { select: { name: true } } },
  });
  if (!memory) notFound();

  const date = memory.capturedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const text = [memory.title, `${memory.child.name} · ${date}`, memory.body].filter(Boolean).join("\n\n");
  const extension = memory.mediaMime?.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "bin";

  return (
    <AppShell active="memories" userName={user.name}>
      <header className="profile-detail-heading">
        <div><p className="eyebrow">Share a keepsake</p><h1 className="display">A moment to pass along.</h1></div>
        <Link className="button button-secondary" href={`/memories/${memory.id}`}><ArrowLeft aria-hidden="true" size={16} />Back to memory</Link>
      </header>
      <section aria-labelledby="share-memory-title" className="memory-share-card">
        <div className="memory-share-preview">
          {memory.type === "photo" && memory.mediaPath ? <img src={`/api/media/${memory.id}`} alt={memory.title} /> : memory.type === "video" && memory.mediaPath ? <video src={`/api/media/${memory.id}`} controls preload="metadata" /> : (
            <div className={`memory-share-placeholder memory-share-placeholder-${memory.type}`}>
              {memory.type === "voice" ? <Mic2 aria-hidden="true" size={34} /> : memory.type === "written" ? <Heart aria-hidden="true" size={34} /> : <ImageIcon aria-hidden="true" size={34} />}
              {memory.type === "video" ? <Play aria-hidden="true" size={15} /> : null}
            </div>
          )}
        </div>
        <div className="memory-share-copy">
          <p className="eyebrow">{memory.child.name}&apos;s memory · {date}</p>
          <h2 id="share-memory-title">{memory.title}</h2>
          {memory.body ? <p>{memory.body}</p> : null}
          <MemoryShareAction
            title={memory.title}
            text={text}
            mediaUrl={memory.mediaPath ? `/api/media/${memory.id}` : undefined}
            fileName={memory.mediaPath ? `little-chapters-memory.${extension}` : undefined}
            mediaType={memory.mediaMime ?? undefined}
          />
          <p className="memory-share-privacy"><LockKeyhole aria-hidden="true" size={15} />Only the content above is sent after you choose a sharing app. No public link is created.</p>
        </div>
      </section>
    </AppShell>
  );
}
