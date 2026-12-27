"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { memorySchema } from "@/lib/validators/memory";
import { deletePrivateMemoryFile } from "@/lib/memory-storage";

export async function updateMemory(memoryId: string, formData: FormData) {
  const user = await requireUser();
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, child: { ownerId: user.id } },
  });
  if (!memory) redirect("/memories");

  const tagsValue = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);

  const parsed = memorySchema.safeParse({
    childId: memory.childId,
    type: memory.type,
    title: formData.get("title"),
    body: formData.get("body") ?? "",
    capturedAt: formData.get("capturedAt"),
    tags: tagsValue,
    milestoneId: String(formData.get("milestoneId") ?? "") || null,
  });

  if (!parsed.success) redirect(`/memories/${memoryId}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Please check the memory details.")}`);
  if (memory.type === "written" && !parsed.data.body) {
    redirect(`/memories/${memoryId}/edit?error=${encodeURIComponent("Add the story content for this written memory.")}`);
  }

  if (parsed.data.milestoneId) {
    const milestone = await prisma.milestone.findFirst({
      where: { id: parsed.data.milestoneId, childId: memory.childId, child: { ownerId: user.id } },
    });
    if (!milestone) redirect(`/memories/${memoryId}/edit?error=${encodeURIComponent("That milestone could not be found.")}`);
  }

  await prisma.memory.update({
    where: { id: memory.id },
    data: {
      title: parsed.data.title,
      body: parsed.data.body,
      capturedAt: new Date(`${parsed.data.capturedAt}T00:00:00.000Z`),
      tags: JSON.stringify(parsed.data.tags),
      milestoneId: parsed.data.milestoneId,
    },
  });

  revalidatePath("/", "layout");
  redirect(`/memories/${memoryId}`);
}

export async function deleteMemory(memoryId: string) {
  const user = await requireUser();
  const memory = await prisma.memory.findFirst({
    where: { id: memoryId, child: { ownerId: user.id } },
  });
  if (!memory) redirect("/memories");

  await prisma.memory.delete({ where: { id: memory.id } });
  try {
    await deletePrivateMemoryFile(memory.mediaPath, user.id);
  } catch (error) {
    console.error("Could not remove deleted memory media from private storage.", error);
    throw new Error("The memory was deleted, but its private media could not be removed.");
  }

  revalidatePath("/", "layout");
  redirect("/memories");
}
