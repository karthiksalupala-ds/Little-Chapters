import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { AiAssistedInput, AiAssistedTextarea } from "@/components/ai-assisted-textarea";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { updateMilestone } from "@/lib/milestone-actions";
import { prisma } from "@/lib/prisma";

export const instant = false;

type EditMilestoneProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function EditMilestonePage({ params, searchParams }: EditMilestoneProps) {
  const user = await requireUser();
  const { id } = await params;
  const { error } = await searchParams;
  const milestone = await prisma.milestone.findFirst({ where: { id, child: { ownerId: user.id } } });
  if (!milestone) notFound();
  const action = updateMilestone.bind(null, milestone.id);

  return (
    <AppShell active="milestones" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">Edit milestone</p><h1 className="display">{milestone.title}</h1></div><Link className="button button-secondary" href={`/milestones/${milestone.id}`}><ArrowLeft aria-hidden="true" size={16} />Back</Link></header>
      <section className="memory-form-card">
        <form action={action} className="memory-form">
          {error ? <p className="form-alert" role="alert">{error}</p> : null}
          <div className="memory-form-grid"><div className="field"><label className="field-label" htmlFor="category">Category</label><AiAssistedInput context="milestone" field="category" className="field-input" id="category" name="category" required maxLength={40} defaultValue={milestone.category} subjectFieldId="title" /></div><div className="field"><label className="field-label" htmlFor="scheduledOn">Milestone date</label><input className="field-input" id="scheduledOn" name="scheduledOn" type="date" required defaultValue={milestone.scheduledOn?.toISOString().slice(0, 10)} /></div></div>
          <div className="field"><label className="field-label" htmlFor="title">Title</label><AiAssistedInput context="milestone" field="title" className="field-input" id="title" name="title" required minLength={2} maxLength={120} defaultValue={milestone.title} subjectFieldId="notes" /></div>
          <div className="field"><label className="field-label" htmlFor="remindAt">In-app reminder date <span>(optional)</span></label><input className="field-input" id="remindAt" name="remindAt" type="date" defaultValue={milestone.remindAt?.toISOString().slice(0, 10)} /></div>
          <div className="field"><label className="field-label" htmlFor="notes">Notes <span>(optional)</span></label><AiAssistedTextarea context="milestone" voiceInput className="field-input memory-textarea" id="notes" name="notes" maxLength={1000} defaultValue={milestone.notes} subjectFieldId="title" /></div>
          <button className="button button-primary memory-submit" type="submit">Save changes</button>
        </form>
      </section>
    </AppShell>
  );
}
