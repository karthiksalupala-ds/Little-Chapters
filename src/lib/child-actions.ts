"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { childProfileSchema } from "@/lib/validators/child";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function formError(pathname: string, message: string): never {
  redirect(`${pathname}?error=${encodeURIComponent(message)}`);
}

function photoExtension(file: File) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  return extensions[file.type] ?? null;
}

async function saveProfilePhoto(file: File | null) {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Profile photo must be 5 MB or smaller.");

  const extension = photoExtension(file);
  if (!extension) throw new Error("Profile photo must be a JPG, PNG or WebP image.");

  const uploadDirectory = path.join(process.cwd(), "public", "uploads", "children");
  await mkdir(uploadDirectory, { recursive: true });

  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(uploadDirectory, filename), Buffer.from(await file.arrayBuffer()));
  return `/uploads/children/${filename}`;
}

async function deleteProfilePhoto(photoPath: string | null) {
  if (!photoPath?.startsWith("/uploads/children/")) return;
  const filename = path.basename(photoPath);
  await unlink(path.join(process.cwd(), "public", "uploads", "children", filename)).catch(() => undefined);
}

export async function createChildProfile(formData: FormData) {
  const user = await requireUser();
  const parsed = childProfileSchema.safeParse({
    name: formData.get("name"),
    dateOfBirth: formData.get("dateOfBirth"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) formError("/onboarding", parsed.error.issues[0]?.message ?? "Please check the profile details.");

  try {
    const photo = formData.get("photo");
    const photoPath = await saveProfilePhoto(photo instanceof File ? photo : null);

    await prisma.child.create({
      data: {
        ownerId: user.id,
        name: parsed.data.name,
        dateOfBirth: new Date(`${parsed.data.dateOfBirth}T00:00:00.000Z`),
        notes: parsed.data.notes,
        photoPath,
      },
    });
  } catch (error) {
    formError("/onboarding", error instanceof Error ? error.message : "We could not save the child profile.");
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function updateChildProfile(childId: string, formData: FormData) {
  const user = await requireUser();
  const parsed = childProfileSchema.safeParse({
    name: formData.get("name"),
    dateOfBirth: formData.get("dateOfBirth"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) formError(`/children/${childId}/edit`, parsed.error.issues[0]?.message ?? "Please check the profile details.");

  const existing = await prisma.child.findFirst({
    where: { id: childId, ownerId: user.id },
  });
  if (!existing) formError("/dashboard", "That child profile could not be found.");

  try {
    const photo = formData.get("photo");
    const newPhotoPath = await saveProfilePhoto(photo instanceof File ? photo : null);

    await prisma.child.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        dateOfBirth: new Date(`${parsed.data.dateOfBirth}T00:00:00.000Z`),
        notes: parsed.data.notes,
        ...(newPhotoPath ? { photoPath: newPhotoPath } : {}),
      },
    });

    if (newPhotoPath) await deleteProfilePhoto(existing.photoPath);
  } catch (error) {
    formError(`/children/${childId}/edit`, error instanceof Error ? error.message : "We could not update the child profile.");
  }

  revalidatePath("/", "layout");
  redirect(`/children/${childId}`);
}
