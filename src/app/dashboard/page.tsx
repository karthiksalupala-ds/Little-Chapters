import Link from "next/link";

import { Heart, Plus } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export const instant = false;

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <AppShell active="home" userName={user.name}>
      <header className="page-heading"><p className="eyebrow">Your family home</p><h1 className="display">A place for what matters.</h1><p>Begin by adding a child profile. Once your family&apos;s story begins, this is where its newest chapters will live.</p></header>
      <section aria-labelledby="first-chapter-title" className="empty-state"><div className="empty-icon"><Heart aria-hidden="true" size={21} /></div><h2 id="first-chapter-title">Begin the first chapter.</h2><p>Set up a private profile for your child. You&apos;ll be able to keep memories, milestones, and stories together from there.</p><Link className="button button-primary" href="/onboarding"><Plus aria-hidden="true" size={17} />Create a child profile</Link></section>
    </AppShell>
  );
}
