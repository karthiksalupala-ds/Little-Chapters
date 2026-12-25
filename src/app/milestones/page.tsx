import Link from "next/link";
import { Flag, Plus } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

type MilestonesPageProps = { searchParams: Promise<{ childId?: string }> };

export default async function MilestonesPage({ searchParams }: MilestonesPageProps) {
  const user = await requireUser();
  const { childId } = await searchParams;
  const children = await prisma.child.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "asc" } });
  if (children.length === 0) {
    return <AppShell active="milestones" userName={user.name}><header className="profiles-heading"><div><p className="eyebrow">Growing up</p><h1 className="display">Milestones.</h1></div></header><section className="empty-state"><h2>Create a child profile first.</h2><p>Milestones belong to a child profile.</p><Link className="button button-primary" href="/onboarding">Create child profile</Link></section></AppShell>;
  }

  const selectedChild = children.find((child) => child.id === childId) ?? children[0];
  const milestones = await prisma.milestone.findMany({
    where: { childId: selectedChild.id, child: { ownerId: user.id } },
    orderBy: [{ status: "asc" }, { scheduledOn: "asc" }, { createdAt: "desc" }],
  });
  const upcoming = milestones.filter((item) => item.status === "upcoming");
  const completed = milestones.filter((item) => item.status === "completed");

  function formatDate(date: Date | null) {
    return date?.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) ?? "No date";
  }

  return (
    <AppShell active="milestones" userName={user.name}>
      <header className="profiles-heading"><div><p className="eyebrow">Growing up</p><h1 className="display">{selectedChild.name}&apos;s milestones.</h1></div><Link className="button button-primary" href={`/milestones/new?childId=${selectedChild.id}`}><Plus aria-hidden="true" size={17} />Add milestone</Link></header>
      {children.length > 1 ? (
        <form className="memory-child-filter" action="/milestones" method="get"><label htmlFor="childId">Child profile</label><select id="childId" name="childId" defaultValue={selectedChild.id}>{children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}</select><button type="submit">View milestones</button></form>
      ) : null}
      {milestones.length === 0 ? (
        <section className="empty-state"><div className="empty-icon"><Flag aria-hidden="true" size={21} /></div><h2>The first milestone is waiting.</h2><p>Add a meaningful moment, first step or custom milestone for {selectedChild.name}.</p><Link className="button button-primary" href={`/milestones/new?childId=${selectedChild.id}`}><Plus aria-hidden="true" size={17} />Add milestone</Link></section>
      ) : (
        <div className="milestone-board">
          <section className="milestone-section"><header><p>Upcoming</p><h2>{upcoming.length}</h2></header>{upcoming.length ? <div className="milestone-card-grid">{upcoming.map((item) => <Link className="milestone-card" href={`/milestones/${item.id}`} key={item.id}><div><span>{item.category}</span><h3>{item.title}</h3><p>{formatDate(item.scheduledOn)}</p>{item.remindAt ? <small>Reminder set for {formatDate(item.remindAt)}</small> : null}</div></Link>)}</div> : <p className="milestone-empty-copy">No upcoming milestones.</p>}</section>
          <section className="milestone-section"><header><p>Completed</p><h2>{completed.length}</h2></header>{completed.length ? <div className="milestone-card-grid">{completed.map((item) => <Link className="milestone-card milestone-card-completed" href={`/milestones/${item.id}`} key={item.id}><div><span>{item.category}</span><h3>{item.title}</h3><p>Completed {formatDate(item.completedOn)}</p></div></Link>)}</div> : <p className="milestone-empty-copy">No completed milestones yet.</p>}</section>
        </div>
      )}
    </AppShell>
  );
}
