/* eslint-disable @next/next/no-img-element -- private memory media is served through an authenticated dynamic route. */
import Link from "next/link";
import Image from "next/image";
import { BookHeart, Heart, Image as ImageIcon, Play, Plus, UserRound, Users } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAge } from "@/lib/child-profile";
import { dismissMilestoneReminder } from "@/lib/milestone-actions";

export const instant = false;

type DashboardPageProps = { searchParams: Promise<{ childId?: string }> };

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await requireUser();
  const { childId } = await searchParams;
  const children = await prisma.child.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });

  if (children.length === 0) {
    return (
      <AppShell active="home" userName={user.name}>
        <header className="page-heading"><p className="eyebrow">Your family home</p><h1 className="display">A place for what matters.</h1><p>Begin by adding a child profile. Once their story starts, this is where it will live.</p></header>
        <section aria-labelledby="first-chapter-title" className="empty-state"><div className="empty-icon"><Heart aria-hidden="true" size={21} /></div><h2 id="first-chapter-title">Begin the first chapter.</h2><p>Set up a private profile for your child. You&apos;ll be able to keep memories, milestones and stories together from there.</p><Link className="button button-primary" href="/onboarding"><Plus aria-hidden="true" size={17} />Create a child profile</Link></section>
      </AppShell>
    );
  }

  const selectedChild = children.find((child) => child.id === childId) ?? children[0];
  const dateOfBirth = selectedChild.dateOfBirth.toISOString().slice(0, 10);
  const [memoryCount, storyCount, recentMemories, upcomingMilestones, dismissedKeys] = await Promise.all([
    prisma.memory.count({ where: { childId: selectedChild.id, child: { ownerId: user.id } } }),
    prisma.story.count({ where: { childId: selectedChild.id, child: { ownerId: user.id } } }),
    prisma.memory.findMany({
      where: { childId: selectedChild.id, child: { ownerId: user.id } },
      orderBy: { capturedAt: "desc" },
      take: 4,
    }),
    prisma.milestone.findMany({
      where: {
        childId: selectedChild.id,
        status: "upcoming",
        child: { ownerId: user.id },
        OR: [{ scheduledOn: { gte: new Date() } }, { scheduledOn: null }],
      },
      orderBy: { scheduledOn: "asc" },
      take: 3,
    }),
    prisma.dismissedAlert.findMany({
      where: { userId: user.id, key: { startsWith: "milestone:" } },
      select: { key: true },
    }),
  ]);
  const dismissedSet = new Set(dismissedKeys.map((item) => item.key));
  const visibleMilestones = upcomingMilestones.filter((item) => !dismissedSet.has(`milestone:${item.id}`));

  return (
    <AppShell active="home" userName={user.name}>
      <header className="dashboard-heading"><div><p className="eyebrow">Your family home</p><h1 className="display">Good to have you here, {user.name.split(" ")[0]}.</h1></div>{children.length > 1 ? <form className="child-switcher" action="/dashboard" method="get"><label htmlFor="childId">Viewing</label><select id="childId" name="childId" defaultValue={selectedChild.id}>{children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}</select><button type="submit">Switch</button></form> : null}</header>
      {memoryCount === 0 ? (
        <section aria-labelledby="first-chapter-title" className="empty-state dashboard-memory-empty">
          <div className="empty-icon"><Heart aria-hidden="true" size={21} /></div>
          <h2 id="first-chapter-title">What should I do next?</h2>
          <p>Start {selectedChild.name}&apos;s private timeline with a photo, video, voice note or written memory.</p>
          <Link className="button button-primary" href={`/memories/new?childId=${selectedChild.id}`}><Plus aria-hidden="true" size={17} />Add your first memory</Link>
        </section>
      ) : null}
    <section aria-label="Family overview" className="dashboard-overview">
      <article className="dashboard-stat-card dashboard-stat-card-children">
        <span className="dashboard-stat-icon"><Users aria-hidden="true" size={18} /></span>
        <div><strong>{children.length}</strong><span>{children.length === 1 ? "Child profile" : "Child profiles"}</span></div>
        <Link href="/children" aria-label="View child profiles">View</Link>
      </article>
      <article className="dashboard-stat-card dashboard-stat-card-memories">
        <span className="dashboard-stat-icon"><ImageIcon aria-hidden="true" size={18} /></span>
        <div><strong>{memoryCount}</strong><span>{memoryCount === 1 ? "Saved memory" : "Saved memories"}</span></div>
        <Link href={`/memories?childId=${selectedChild.id}`} aria-label="View saved memories">View</Link>
      </article>
      <article className="dashboard-stat-card dashboard-stat-card-stories">
        <span className="dashboard-stat-icon"><BookHeart aria-hidden="true" size={18} /></span>
        <div><strong>{storyCount}</strong><span>{storyCount === 1 ? "Story" : "Stories"}</span></div>
        <Link href={`/stories?childId=${selectedChild.id}`} aria-label="View stories">View</Link>
      </article>
    </section>
      <section className="child-profile-summary" aria-labelledby="selected-child-title">
        <div className="child-avatar">{selectedChild.photoPath ? <Image src={`/api/child-photo/${selectedChild.id}`} alt="" width={74} height={74} unoptimized /> : <UserRound aria-hidden="true" size={30} />}</div>
        <div><p>Selected child</p><h2 id="selected-child-title">{selectedChild.name}</h2><span>{formatAge(selectedChild.dateOfBirth)} · Born {new Date(`${dateOfBirth}T00:00:00.000Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</span></div>
        <Link className="button button-secondary" href={`/children/${selectedChild.id}`}>View profile</Link>
      </section>
      {memoryCount > 0 ? (
        <section className="dashboard-memories" aria-labelledby="recent-memories-title">
          <div className="dashboard-memories-heading"><div><p>Memory timeline</p><h2 id="recent-memories-title">{memoryCount} saved {memoryCount === 1 ? "memory" : "memories"}</h2></div><Link className="button button-primary" href={`/memories/new?childId=${selectedChild.id}`}><Plus aria-hidden="true" size={17} />Add memory</Link></div>
          <div className="dashboard-memory-grid">
            {recentMemories.map((memory) => (
              <Link className="dashboard-memory-card" href={`/memories/${memory.id}`} key={memory.id}>
                {memory.type === "photo" && memory.mediaPath ? <img src={`/api/media/${memory.id}`} alt="" loading="lazy" /> : memory.type === "video" && memory.mediaPath ? <div className="dashboard-memory-kind-video"><video src={`/api/media/${memory.id}`} muted playsInline preload="metadata" aria-hidden="true" /><span><Play aria-hidden="true" size={16} fill="currentColor" /></span></div> : <div className={`dashboard-memory-kind dashboard-memory-kind-${memory.type}`}>{memory.type}</div>}
                <div><p>{memory.capturedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</p><h3>{memory.title}</h3></div>
              </Link>
            ))}
          </div>
          <Link className="dashboard-view-all" href={`/memories?childId=${selectedChild.id}`}>View full timeline</Link>
        </section>
      ) : null}
      {visibleMilestones.length ? (
        <section className="dashboard-milestones" aria-labelledby="dashboard-milestones-title">
          <div className="dashboard-memories-heading"><div><p>Coming up</p><h2 id="dashboard-milestones-title">Upcoming milestones</h2></div><Link className="button button-secondary" href={`/milestones?childId=${selectedChild.id}`}>View all</Link></div>
          <div className="dashboard-milestone-grid">
            {visibleMilestones.map((item) => (
              <article className="dashboard-milestone-card" key={item.id}>
                <div><span>{item.category}</span><h3>{item.title}</h3><p>{item.scheduledOn?.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) ?? "Date not set"}</p></div>
                <div className="dashboard-milestone-actions"><Link href={`/milestones/${item.id}`} aria-label={`View ${item.title}`}>View</Link><form action={dismissMilestoneReminder.bind(null, item.id)}><button type="submit">Dismiss</button></form></div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <Link className="dashboard-add-child" href="/onboarding"><Plus aria-hidden="true" size={16} />Add another child</Link>
    </AppShell>
  );
}
