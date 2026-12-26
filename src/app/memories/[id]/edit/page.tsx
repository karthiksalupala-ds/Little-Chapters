import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { AiAssistedInput, AiAssistedTextarea } from "@/components/ai-assisted-textarea";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { updateMemory } from "@/lib/memory-actions";
import { prisma } from "@/lib/prisma";

export const instant = false;

type EditMemoryPageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function EditMemoryPage({ params, searchParams }: EditMemoryPageProps) {
  const user = await requireUser();
  const { id } = await params;
  const { error } = await searchParams;
  const memory = await prisma.memory.findFirst({
    where: { id, child: { ownerId: user.id } },
  });
  if (!memory) notFound();

  let tags: string[] = [];
  try { tags = JSON.parse(memory.tags) as string[]; } catch { tags = []; }
  const milestones = await prisma.milestone.findMany({
    where: { childId: memory.childId, child: { ownerId: user.id } },
    orderBy: { createdAt: "desc" },
  });
  const action = updateMemory.bind(null, memory.id);

  return (
    <AppShell active="memories" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">Edit memory</p><h1 className="display">{memory.title}</h1></div><Link className="button button-secondary" href={`/memories/${memory.id}`}><ArrowLeft aria-hidden="true" size={16} />Back</Link></header>
      <section className="memory-form-card">
        <form action={action} className="memory-form">
          {error ? <p className="form-alert" role="alert">{error}</p> : null}
          <div className="field"><label className="field-label" htmlFor="title">Title</label><AiAssistedInput context="memory" field="title" className="field-input" id="title" name="title" required minLength={2} maxLength={120} defaultValue={memory.title} subjectFieldId="body" memoryType={memory.type === "photo" || memory.type === "video" || memory.type === "voice" || memory.type === "written" ? memory.type : undefined} /></div>
          <div className="field"><label className="field-label" htmlFor="capturedAt">Memory date</label><input className="field-input" id="capturedAt" name="capturedAt" type="date" required max={new Date().toISOString().slice(0, 10)} defaultValue={memory.capturedAt.toISOString().slice(0, 10)} /></div>
          <div className="field"><label className="field-label" htmlFor="body">{memory.type === "written" ? "Your story" : "Personal note"} <span>(optional)</span></label><AiAssistedTextarea context="memory" voiceInput className={`field-input memory-textarea${memory.type === "written" ? " memory-story-editor" : ""}`} id="body" name="body" maxLength={10000} defaultValue={memory.body} subjectFieldId="title" memoryType={memory.type === "photo" || memory.type === "video" || memory.type === "voice" || memory.type === "written" ? memory.type : undefined} /></div>
          <div className="field"><label className="field-label" htmlFor="tags">Tags <span>(optional)</span></label><AiAssistedInput context="memory" field="tags" className="field-input" id="tags" name="tags" maxLength={400} defaultValue={tags.join(", ")} subjectFieldId="title" /></div>
          {milestones.length ? (
            <div className="field"><label className="field-label" htmlFor="milestoneId">Milestone <span>(optional)</span></label><select className="field-input" id="milestoneId" name="milestoneId" defaultValue={memory.milestoneId ?? ""}><option value="">No milestone</option>{milestones.map((milestone) => <option key={milestone.id} value={milestone.id}>{milestone.title}</option>)}</select></div>
          ) : null}
          <button className="button button-primary memory-submit" type="submit">Save changes</button>
        </form>
      </section>
    </AppShell>
  );
}
