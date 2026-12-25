"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { milestoneSchema } from "@/lib/validators/milestone";

function safeRedirect(pathname: string, message: string): never {
  redirect(`${pathname}?error=${encodeURIComponent(message)}`);
}

async function ownedChild(userId: string, childId: string) {
  return prisma.child.findFirst({ where: { id: childId, ownerId: userId } });
}

export async function createMilestone(formData: FormData) {
  const user = await requireUser();
  const parsed = milestoneSchema.safeParse({
    childId: formData.get("childId"),
    title: formData.get("title"),
    category: formData.get("category"),
    scheduledOn: formData.get("scheduledOn"),
    remindAt: formData.get("remindAt") || null,
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) safeRedirect("/milestones/new", parsed.error.issues[0]?.message ?? "Please check the milestone.");
  if (!(await ownedChild(user.id, parsed.data.childId))) safeRedirect("/milestones", "That child profile could not be found.");

  await prisma.milestone.create({
    data: {
      childId: parsed.data.childId,
      title: parsed.data.title,
      category: parsed.data.category,
      scheduledOn: new Date(`${parsed.data.scheduledOn}T00:00:00.000Z`),
      remindAt: parsed.data.remindAt ? new Date(`${parsed.data.remindAt}T00:00:00.000Z`) : null,
      notes: parsed.data.notes,
      status: "upcoming",
      source: "custom",
    },
  });
  revalidatePath("/", "layout");
  redirect(`/milestones?childId=${parsed.data.childId}`);
}

export async function updateMilestone(milestoneId: string, formData: FormData) {
  const user = await requireUser();
  const existing = await prisma.milestone.findFirst({
    where: { id: milestoneId, child: { ownerId: user.id } },
  });
  if (!existing) safeRedirect("/milestones", "That milestone could not be found.");

  const parsed = milestoneSchema.safeParse({
    childId: existing.childId,
    title: formData.get("title"),
    category: formData.get("category"),
    scheduledOn: formData.get("scheduledOn"),
    remindAt: formData.get("remindAt") || null,
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) safeRedirect(`/milestones/${milestoneId}/edit`, parsed.error.issues[0]?.message ?? "Please check the milestone.");

  await prisma.milestone.update({
    where: { id: existing.id },
    data: {
      title: parsed.data.title,
      category: parsed.data.category,
      scheduledOn: new Date(`${parsed.data.scheduledOn}T00:00:00.000Z`),
      remindAt: parsed.data.remindAt ? new Date(`${parsed.data.remindAt}T00:00:00.000Z`) : null,
      notes: parsed.data.notes,
    },
  });
  revalidatePath("/", "layout");
  redirect(`/milestones/${milestoneId}`);
}

export async function completeMilestone(milestoneId: string) {
  const user = await requireUser();
  const existing = await prisma.milestone.findFirst({ where: { id: milestoneId, child: { ownerId: user.id } } });
  if (!existing) safeRedirect("/milestones", "That milestone could not be found.");
  await prisma.milestone.update({
    where: { id: existing.id },
    data: { status: "completed", completedOn: new Date() },
  });
  revalidatePath("/", "layout");
  redirect(`/milestones/${milestoneId}`);
}

export async function reopenMilestone(milestoneId: string) {
  const user = await requireUser();
  const existing = await prisma.milestone.findFirst({ where: { id: milestoneId, child: { ownerId: user.id } } });
  if (!existing) safeRedirect("/milestones", "That milestone could not be found.");
  await prisma.milestone.update({
    where: { id: existing.id },
    data: { status: "upcoming", completedOn: null },
  });
  revalidatePath("/", "layout");
  redirect(`/milestones/${milestoneId}`);
}

export async function deleteMilestone(milestoneId: string) {
  const user = await requireUser();
  const existing = await prisma.milestone.findFirst({ where: { id: milestoneId, child: { ownerId: user.id } } });
  if (!existing) safeRedirect("/milestones", "That milestone could not be found.");
  await prisma.milestone.delete({ where: { id: existing.id } });
  revalidatePath("/", "layout");
  redirect(`/milestones?childId=${existing.childId}`);
}

export async function dismissMilestoneReminder(milestoneId: string) {
  const user = await requireUser();
  const existing = await prisma.milestone.findFirst({
    where: { id: milestoneId, child: { ownerId: user.id } },
  });
  if (!existing) safeRedirect("/milestones", "That milestone could not be found.");
  await prisma.dismissedAlert.upsert({
    where: { userId_key: { userId: user.id, key: `milestone:${existing.id}` } },
    update: {},
    create: { userId: user.id, childId: existing.childId, key: `milestone:${existing.id}` },
  });
  revalidatePath("/", "layout");
  redirect("/dashboard");
}
