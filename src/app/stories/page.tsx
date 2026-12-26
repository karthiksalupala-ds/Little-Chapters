import Link from "next/link";
import { ArrowRight, BookHeart, Plus, Sparkles } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { StoryStudio } from "@/components/story-studio";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

type StoriesPageProps = { searchParams: Promise<{ childId?: string }> };

export default async function StoriesPage({ searchParams }: StoriesPageProps) {
  const user = await requireUser();
  const { childId } = await searchParams;
  const children = await prisma.child.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });

  if (children.length === 0) {
    return (
      <AppShell active="stories" userName={user.name}>
        <header className="profiles-heading"><div><p className="eyebrow">Little Chapters AI</p><h1 className="display">Birthday stories.</h1></div></header>
        <section className="empty-state"><div className="empty-icon"><BookHeart aria-hidden="true" size={21} /></div><h2>Create a child profile first.</h2><p>Choose a child profile before bringing their memories together into a story.</p><Link className="button button-primary" href="/onboarding"><Plus aria-hidden="true" size={17} />Create child profile</Link></section>
      </AppShell>
    );
  }

  const selectedChild = children.find((child) => child.id === childId) ?? children[0];
  const [memories, stories] = await Promise.all([
    prisma.memory.findMany({
      where: { childId: selectedChild.id, status: "approved", child: { ownerId: user.id } },
      orderBy: [{ capturedAt: "desc" }, { id: "desc" }],
      take: 60,
      select: { id: true, type: true, title: true, body: true, capturedAt: true, mediaPath: true },
    }),
    prisma.story.findMany({
      where: { child: { ownerId: user.id } },
      include: { child: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <AppShell active="stories" userName={user.name}>
      <header className="profiles-heading"><div><p className="eyebrow">Little Chapters AI</p><h1 className="display">Birthday Story Studio.</h1></div><span className="story-private-note"><Sparkles aria-hidden="true" size={16} />Private, parent-reviewed stories</span></header>
      {children.length > 1 ? (
        <form className="memory-child-filter" action="/stories" method="get">
          <label htmlFor="story-child">Child profile</label>
          <select id="story-child" name="childId" defaultValue={selectedChild.id}>
            {children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}
          </select>
          <button type="submit">Choose child</button>
        </form>
      ) : null}

      <StoryStudio
        childId={selectedChild.id}
        childName={selectedChild.name}
        memories={memories.map((memory) => ({
          id: memory.id,
          type: memory.type,
          title: memory.title,
          body: memory.body,
          capturedAt: memory.capturedAt.toISOString(),
          hasMedia: Boolean(memory.mediaPath),
        }))}
      />

      <section className="story-library" aria-labelledby="story-library-heading">
        <header className="story-section-heading"><div><p className="eyebrow">Your library</p><h2 id="story-library-heading">Stories to keep.</h2></div><span>{stories.length} {stories.length === 1 ? "story" : "stories"}</span></header>
        {stories.length ? (
          <div className="story-library-grid">
            {stories.map((story) => (
              <Link className="story-library-card" href={`/stories/${story.id}`} key={story.id}>
                <span className="story-library-icon"><BookHeart aria-hidden="true" size={20} /></span>
                <span className="story-library-copy"><small>{story.child.name} · {story.ageLabel}</small><strong>{story.title}</strong><span>{story.draftStatus === "approved" ? "Parent approved" : "Draft · review needed"}{story.narrationStatus === "ready" ? " · Narrated" : ""}</span></span>
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="story-library-empty">Your first story draft will appear here, ready for you to review.</p>
        )}
      </section>
    </AppShell>
  );
}
