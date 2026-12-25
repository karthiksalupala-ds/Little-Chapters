import Link from "next/link";
import Image from "next/image";
import { Heart, Plus, UserRound } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAge } from "@/lib/child-profile";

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

  return (
    <AppShell active="home" userName={user.name}>
      <header className="dashboard-heading"><div><p className="eyebrow">Your family home</p><h1 className="display">Good to have you here, {user.name.split(" ")[0]}.</h1></div>{children.length > 1 ? <form className="child-switcher" action="/dashboard" method="get"><label htmlFor="childId">Viewing</label><select id="childId" name="childId" defaultValue={selectedChild.id}>{children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}</select><button type="submit">Switch</button></form> : null}</header>
      <section className="child-profile-summary" aria-labelledby="selected-child-title">
        <div className="child-avatar">{selectedChild.photoPath ? <Image src={selectedChild.photoPath} alt="" width={74} height={74} /> : <UserRound aria-hidden="true" size={30} />}</div>
        <div><p>Selected child</p><h2 id="selected-child-title">{selectedChild.name}</h2><span>{formatAge(selectedChild.dateOfBirth)} · Born {new Date(`${dateOfBirth}T00:00:00.000Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</span></div>
        <Link className="button button-secondary" href={`/children/${selectedChild.id}`}>View profile</Link>
      </section>
      <section aria-labelledby="first-chapter-title" className="empty-state dashboard-memory-empty">
        <div className="empty-icon"><Heart aria-hidden="true" size={21} /></div>
        <h2 id="first-chapter-title">The first memory is waiting.</h2>
        <p>{selectedChild.name}&apos;s private timeline is ready. Memory capture will be added in the next product phase.</p>
        <button className="button button-primary" type="button" disabled><Plus aria-hidden="true" size={17} />Add first memory <span className="coming-soon">Soon</span></button>
      </section>
      <Link className="dashboard-add-child" href="/onboarding"><Plus aria-hidden="true" size={16} />Add another child</Link>
    </AppShell>
  );
}
