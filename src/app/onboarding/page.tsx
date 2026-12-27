import { LockKeyhole, UserRoundPlus } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { ChildProfileForm } from "@/components/child-profile-form";
import { createChildProfile } from "@/lib/child-actions";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMediaStorageMode } from "@/lib/vercel-blob-storage";

export const instant = false;

type OnboardingPageProps = { searchParams: Promise<{ error?: string }> };

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const user = await requireUser();
  const { error } = await searchParams;
  const existingProfiles = await prisma.child.count({ where: { ownerId: user.id } });

  // Existing parents can always add another child, but a direct onboarding
  // visit after first-time setup should not feel like a required reset.
  // This page is intentionally used for both first setup and adding profiles.

  return (
    <AppShell active="begin" userName={user.name}>
      <header className="page-heading"><p className="eyebrow">{existingProfiles === 0 ? "Begin a family story" : "Add to your family"}</p><h1 className="display">{existingProfiles === 0 ? "A gentle start." : "Another little chapter."}</h1><p>Create a private profile for a child. Their memories, milestones and stories will belong to this family account.</p></header>
      <section className="profile-layout" aria-labelledby="child-profile-title">
        <div className="profile-form-card">
          <div className="profile-form-heading"><div className="empty-icon"><UserRoundPlus aria-hidden="true" size={21} /></div><div><p>Child profile</p><h2 id="child-profile-title">{existingProfiles === 0 ? "Who are we remembering?" : "Create another profile"}</h2></div></div>
          <ChildProfileForm action={createChildProfile} error={error} submitLabel={existingProfiles === 0 ? "Create profile" : "Add child profile"} userId={user.id} storageMode={getMediaStorageMode()} />
        </div>
        <aside className="profile-privacy-card"><LockKeyhole aria-hidden="true" size={20} /><strong>Private by default</strong><p>Child profiles and family memories are available only to the authenticated parent account. Sharing is not enabled yet.</p></aside>
      </section>
    </AppShell>
  );
}
