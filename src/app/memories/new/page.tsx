import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { MemoryForm } from "@/components/memory-form";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMediaStorageMode } from "@/lib/vercel-blob-storage";

export const instant = false;

type NewMemoryPageProps = { searchParams: Promise<{ childId?: string }> };

export default async function NewMemoryPage({ searchParams }: NewMemoryPageProps) {
  const user = await requireUser();
  const { childId } = await searchParams;
  const children = await prisma.child.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (children.length === 0) {
    return (
      <AppShell active="memories" userName={user.name}>
        <section className="empty-state"><h2>Create a child profile first.</h2><p>Every memory needs a child profile.</p><Link className="button button-primary" href="/onboarding">Create child profile</Link></section>
      </AppShell>
    );
  }
  const milestones = await prisma.milestone.findMany({
    where: { child: { ownerId: user.id }, ...(childId ? { childId } : {}) },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell active="memories" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">Add a memory</p><h1 className="display">Keep this moment.</h1></div><Link className="button button-secondary" href="/memories"><ArrowLeft aria-hidden="true" size={16} />Back to memories</Link></header>
      <section className="memory-form-card"><MemoryForm profiles={children} defaultChildId={childId} milestones={milestones} userId={user.id} storageMode={getMediaStorageMode()} /></section>
    </AppShell>
  );
}
