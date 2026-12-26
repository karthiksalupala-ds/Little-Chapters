/* eslint-disable @next/next/no-img-element -- private memory media is served through an authenticated dynamic route. */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Share2 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { DeleteMemoryButton } from "@/components/delete-memory-button";
import { SarvamMemoryTools } from "@/components/sarvam-memory-tools";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function MemoryDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { from } = await searchParams;
  const safeBack = from?.startsWith("/memories") ? from : "/memories";
  const memory = await prisma.memory.findFirst({
    where: { id, child: { ownerId: user.id } },
    include: { child: { select: { id: true, name: true } } },
  });
  if (!memory) notFound();

  let tags: string[] = [];
  try { tags = JSON.parse(memory.tags) as string[]; } catch { tags = []; }

  return (
    <AppShell active="memories" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">{memory.type} memory · <Link href={`/children/${memory.child.id}`}>{memory.child.name}</Link></p><h1 className="display">{memory.title}</h1></div><div className="memory-detail-actions"><Link className="button button-secondary" href={safeBack}><ArrowLeft aria-hidden="true" size={16} />Timeline</Link><Link className="button button-secondary" href={`/memories/${memory.id}/share`}><Share2 aria-hidden="true" size={16} />Share</Link><Link className="button button-secondary" href={`/memories/${memory.id}/edit`}><Pencil aria-hidden="true" size={16} />Edit</Link></div></header>
      <article className="memory-detail-card">
        {memory.type === "photo" && memory.mediaPath ? <img className="memory-detail-photo" src={`/api/media/${memory.id}`} alt={memory.title} /> : null}
        {memory.type === "video" && memory.mediaPath ? <video className="memory-detail-media" src={`/api/media/${memory.id}`} controls preload="metadata" /> : null}
        {memory.type === "voice" && memory.mediaPath ? <audio className="memory-detail-audio" src={`/api/media/${memory.id}`} controls preload="metadata" /> : null}
        <div className="memory-detail-copy">
          <p className="memory-detail-date">{memory.capturedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
          {memory.body ? <p className={memory.type === "written" ? "memory-written-content" : "memory-personal-note"}>{memory.body}</p> : null}
          {tags.length ? <div className="memory-tags">{tags.map((tag) => <small key={tag}>{tag}</small>)}</div> : null}
          <SarvamMemoryTools memoryId={memory.id} memoryType={memory.type} transcript={memory.transcript} />
          <DeleteMemoryButton memoryId={memory.id} />
        </div>
      </article>
    </AppShell>
  );
}
