import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { AiAssistedInput, AiAssistedTextarea } from "@/components/ai-assisted-textarea";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { createMilestone } from "@/lib/milestone-actions";
import { prisma } from "@/lib/prisma";

export const instant = false;

type NewMilestoneProps = { searchParams: Promise<{ childId?: string; error?: string }> };

export default async function NewMilestonePage({ searchParams }: NewMilestoneProps) {
  const user = await requireUser();
  const { childId, error } = await searchParams;
  const children = await prisma.child.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "asc" } });
  if (children.length === 0) return <AppShell active="milestones" userName={user.name}><section className="empty-state"><h2>Create a child profile first.</h2><Link className="button button-primary" href="/onboarding">Create child profile</Link></section></AppShell>;

  return (
    <AppShell active="milestones" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">Add milestone</p><h1 className="display">Mark a moment.</h1></div><Link className="button button-secondary" href="/milestones"><ArrowLeft aria-hidden="true" size={16} />Back</Link></header>
      <section className="memory-form-card">
        <form action={createMilestone} className="memory-form">
          {error ? <p className="form-alert" role="alert">{error}</p> : null}
          <div className="memory-form-grid"><div className="field"><label className="field-label" htmlFor="childId">Child profile</label><select className="field-input" id="childId" name="childId" required defaultValue={childId ?? children[0].id}>{children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}</select></div><div className="field"><label className="field-label" htmlFor="category">Category</label><AiAssistedInput context="milestone" field="category" className="field-input" id="category" name="category" required maxLength={40} defaultValue="First moment" subjectFieldId="title" /></div></div>
          <div className="field"><label className="field-label" htmlFor="title">Title</label><AiAssistedInput context="milestone" field="title" className="field-input" id="title" name="title" required minLength={2} maxLength={120} placeholder="First steps, first word, birthday..." subjectFieldId="notes" /></div>
          <div className="memory-form-grid"><div className="field"><label className="field-label" htmlFor="scheduledOn">Milestone date</label><input className="field-input" id="scheduledOn" name="scheduledOn" type="date" required /></div><div className="field"><label className="field-label" htmlFor="remindAt">In-app reminder date <span>(optional)</span></label><input className="field-input" id="remindAt" name="remindAt" type="date" /></div></div>
          <div className="field"><label className="field-label" htmlFor="notes">Notes <span>(optional)</span></label><AiAssistedTextarea context="milestone" voiceInput className="field-input memory-textarea" id="notes" name="notes" maxLength={1000} placeholder="A few words to remember this moment..." subjectFieldId="title" /></div>
          <p className="milestone-reminder-note">Reminders are currently shown inside Little Chapters. Email and push notifications are not enabled yet.</p>
          <button className="button button-primary memory-submit" type="submit">Save milestone</button>
        </form>
      </section>
    </AppShell>
  );
}
