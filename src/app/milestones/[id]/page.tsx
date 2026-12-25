import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Pencil, RotateCcw, Trash2 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { completeMilestone, deleteMilestone, reopenMilestone } from "@/lib/milestone-actions";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function MilestoneDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const milestone = await prisma.milestone.findFirst({
    where: { id, child: { ownerId: user.id } },
    include: { child: { select: { id: true, name: true } }, memories: { select: { id: true, title: true, capturedAt: true, type: true } } },
  });
  if (!milestone) notFound();
  const completeAction = completeMilestone.bind(null, milestone.id);
  const reopenAction = reopenMilestone.bind(null, milestone.id);
  const deleteAction = deleteMilestone.bind(null, milestone.id);
  const scheduled = milestone.scheduledOn?.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const completed = milestone.completedOn?.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <AppShell active="milestones" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">{milestone.category} · <Link href={`/children/${milestone.child.id}`}>{milestone.child.name}</Link></p><h1 className="display">{milestone.title}</h1></div><div className="memory-detail-actions"><Link className="button button-secondary" href={`/milestones?childId=${milestone.childId}`}><ArrowLeft aria-hidden="true" size={16} />Milestones</Link><Link className="button button-secondary" href={`/milestones/${milestone.id}/edit`}><Pencil aria-hidden="true" size={16} />Edit</Link></div></header>
      <section className="milestone-detail-card">
        <div className="milestone-detail-status"><span className={milestone.status === "completed" ? "completed" : ""}>{milestone.status}</span><div>{milestone.status === "completed" ? <p>Completed {completed}</p> : <p>Scheduled {scheduled ?? "No date"}</p>}</div></div>
        {milestone.notes ? <p className="milestone-detail-notes">{milestone.notes}</p> : <p className="milestone-detail-notes">No notes have been added.</p>}
        {milestone.remindAt ? <p className="milestone-detail-reminder">In-app reminder date: {milestone.remindAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p> : null}
        {milestone.memories.length ? <div className="milestone-linked-memories"><h2>Linked memories</h2>{milestone.memories.map((memory) => <Link key={memory.id} href={`/memories/${memory.id}`}><span>{memory.type}</span><strong>{memory.title}</strong></Link>)}</div> : null}
        <div className="milestone-detail-actions-row">
          {milestone.status === "upcoming" ? <form action={completeAction}><button className="button button-primary" type="submit"><Check aria-hidden="true" size={16} />Mark completed</button></form> : <form action={reopenAction}><button className="button button-secondary" type="submit"><RotateCcw aria-hidden="true" size={16} />Reopen</button></form>}
          <form action={deleteAction} onSubmit={(event) => { if (!window.confirm("Delete this milestone permanently?")) event.preventDefault(); }}><button className="button memory-delete-button" type="submit"><Trash2 aria-hidden="true" size={16} />Delete</button></form>
        </div>
      </section>
    </AppShell>
  );
}
