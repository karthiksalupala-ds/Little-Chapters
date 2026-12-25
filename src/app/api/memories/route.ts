import "server-only";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deletePrivateMemoryFile, mediaNameMatches, savePrivateMemoryFile } from "@/lib/memory-storage";
import { memorySchema } from "@/lib/validators/memory";

export async function POST(request: Request) {
  const user = await requireUser();
  const formData = await request.formData();

  const tagsValue = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12);

  const parsed = memorySchema.safeParse({
    childId: String(formData.get("childId") ?? ""),
    type: String(formData.get("type") ?? ""),
    title: formData.get("title"),
    body: formData.get("body") ?? "",
    capturedAt: formData.get("capturedAt"),
    tags: tagsValue,
    milestoneId: null,
  });

  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Please check the memory details." }, { status: 400 });
  }

  const child = await prisma.child.findFirst({
    where: { id: parsed.data.childId, ownerId: user.id },
  });
  if (!child) return Response.json({ error: "That child profile could not be found." }, { status: 403 });

  if (parsed.data.type === "written") {
    if (!parsed.data.body) return Response.json({ error: "Add the story content for this written memory." }, { status: 400 });
  }

  if (parsed.data.milestoneId) {
    const milestone = await prisma.milestone.findFirst({
      where: { id: parsed.data.milestoneId, childId: child.id, child: { ownerId: user.id } },
    });
    if (!milestone) return Response.json({ error: "That milestone could not be found." }, { status: 403 });
  }

  let media: { filename: string; mime: string } | null = null;
  try {
    if (parsed.data.type !== "written") {
      const file = formData.get("media");
      if (!(file instanceof File)) return Response.json({ error: "Choose a file for this memory." }, { status: 400 });
      if (!mediaNameMatches(parsed.data.type, file.type, file.name)) {
        return Response.json({ error: "The file name or extension does not match the selected memory type." }, { status: 400 });
      }
      media = await savePrivateMemoryFile(parsed.data.type, file);
    }

    const memory = await prisma.memory.create({
      data: {
        childId: child.id,
        createdById: user.id,
        type: parsed.data.type,
        title: parsed.data.title,
        body: parsed.data.body,
        capturedAt: new Date(`${parsed.data.capturedAt}T00:00:00.000Z`),
        tags: JSON.stringify(parsed.data.tags),
        milestoneId: parsed.data.milestoneId,
        mediaPath: media?.filename ?? null,
        mediaMime: media?.mime ?? null,
      },
    });

    revalidatePath("/", "layout");
    return Response.json({ id: memory.id }, { status: 201 });
  } catch (error) {
    if (typeof media !== "undefined" && media) await deletePrivateMemoryFile(media.filename);
    return Response.json({ error: error instanceof Error ? error.message : "We could not save this memory." }, { status: 400 });
  }
}
