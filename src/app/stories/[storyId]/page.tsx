import Link from "next/link";
import { ArrowLeft, BookHeart } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { StoryReview } from "@/components/story-review";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_STORY_NARRATION_SPEAKER, isStoryNarrationSpeaker } from "@/lib/story-voices";
import { getMediaStorageMode } from "@/lib/vercel-blob-storage";

export const instant = false;

export default async function StoryDetailPage({ params }: { params: Promise<{ storyId: string }> }) {
  const user = await requireUser();
  const { storyId } = await params;
  const story = await prisma.story.findFirst({
    where: { id: storyId, child: { ownerId: user.id } },
    include: { child: { select: { id: true, name: true } } },
  });
  if (!story) notFound();

  let memoryIds: string[] = [];
  try {
    const parsed: unknown = JSON.parse(story.memoryIds);
    if (Array.isArray(parsed)) memoryIds = parsed.filter((id): id is string => typeof id === "string");
  } catch {
    memoryIds = [];
  }
  const memories = memoryIds.length
    ? await prisma.memory.findMany({
      where: { id: { in: memoryIds }, childId: story.childId, child: { ownerId: user.id } },
      select: { id: true, title: true, capturedAt: true, type: true, mediaPath: true },
    })
    : [];
  const memoryById = new Map(memories.map((memory) => [memory.id, memory]));

  return (
    <AppShell active="stories" userName={user.name}>
      <header className="profiles-heading story-detail-heading">
        <div><p className="eyebrow"><Link href="/stories">Birthday Story Studio</Link> · {story.child.name}</p><h1 className="display">{story.title}</h1></div>
        <Link className="button button-secondary" href="/stories"><ArrowLeft aria-hidden="true" size={16} />All stories</Link>
      </header>
      <section className="story-source-panel" aria-labelledby="story-source-heading">
        <div className="story-source-heading"><BookHeart aria-hidden="true" size={18} /><h2 id="story-source-heading">Memories in this story</h2><span>{memoryIds.length}</span></div>
        {memoryIds.length ? (
          <ul>{memoryIds.map((id) => {
            const memory = memoryById.get(id);
            return memory ? (
              <li key={id}><Link href={`/memories/${id}`}><span>{memory.type} · {memory.capturedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</span><strong>{memory.title}</strong></Link></li>
            ) : <li className="story-source-missing" key={id}>A source memory is no longer available.</li>;
          })}</ul>
        ) : <p>No source memory details are available.</p>}
      </section>
      <StoryReview
        childId={story.childId}
        userId={user.id}
        storageMode={getMediaStorageMode()}
        childName={story.child.name}
        photos={memories.filter((memory) => memory.type === "photo" && Boolean(memory.mediaPath)).map(({ id, title }) => ({ id, title }))}
        story={{
          id: story.id,
          title: story.title,
          body: story.body,
          draftStatus: story.draftStatus,
          narrationStatus: story.narrationStatus ?? "not_started",
          narrationSpeaker: isStoryNarrationSpeaker(story.narrationSpeaker) ? story.narrationSpeaker : DEFAULT_STORY_NARRATION_SPEAKER,
          hasAudio: Boolean(story.audioPath),
        }}
      />
    </AppShell>
  );
}
