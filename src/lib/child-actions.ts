"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { childProfileSchema } from "@/lib/validators/child";
import { MAX_PROFILE_PHOTO_BYTES, isUserPrivateMediaPath, profilePhotoExtension } from "@/lib/media-rules";
import { deletePrivateBlob, getMediaStorageMode, verifyPrivateBlobUpload } from "@/lib/vercel-blob-storage";

function formError(pathname: string, message: string): never {
  redirect(`${pathname}?error=${encodeURIComponent(message)}`);
}

async function saveProfilePhoto(file: File | null, formData: FormData, userId: string) {
  const mode = getMediaStorageMode();
  const uploadedPath = String(formData.get("photoPath") ?? "");
  if (mode === "vercel-blob") {
    if (file && file.size > 0) throw new Error("Profile photos must be uploaded directly to private storage.");
    if (!uploadedPath) return null;
    const mime = String(formData.get("photoMime") ?? "");
    const extension = profilePhotoExtension(mime);
    const filename = uploadedPath.split("/").at(-1) ?? "";
    if (!extension || !isUserPrivateMediaPath(uploadedPath, userId, "children") || !filename.endsWith(`.${extension}`)) {
      throw new Error("The uploaded profile photo is invalid.");
    }
    const verified = await verifyPrivateBlobUpload(uploadedPath, userId, "children", mime, MAX_PROFILE_PHOTO_BYTES);
    if (!verified) throw new Error("The uploaded profile photo is missing or invalid. Please try again.");
    return verified.pathname;
  }

  if (uploadedPath) throw new Error("A private storage path cannot be used with local uploads.");
  if (!file || file.size === 0) return null;
  if (file.size > MAX_PROFILE_PHOTO_BYTES) throw new Error("Profile photo must be 5 MB or smaller.");

  const extension = profilePhotoExtension(file.type);
  if (!extension) throw new Error("Profile photo must be a JPG, PNG or WebP image.");

  const uploadDirectory = path.join(process.cwd(), "storage", "children");
  await mkdir(uploadDirectory, { recursive: true });

  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(uploadDirectory, filename), Buffer.from(await file.arrayBuffer()));
  return filename;
}

async function deleteProfilePhoto(photoPath: string | null, userId: string) {
  if (!photoPath) return;
  if (isUserPrivateMediaPath(photoPath, userId, "children")) {
    await deletePrivateBlob(photoPath, userId, "children");
    return;
  }
  const filename = path.basename(photoPath);
  await unlink(path.join(process.cwd(), "storage", "children", filename)).catch(() => undefined);
}

export async function createChildProfile(formData: FormData) {
  const user = await requireUser();
  const parsed = childProfileSchema.safeParse({
    name: formData.get("name"),
    dateOfBirth: formData.get("dateOfBirth"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) formError("/onboarding", parsed.error.issues[0]?.message ?? "Please check the profile details.");

  let photoPath: string | null = null;
  try {
    const photo = formData.get("photo");
    photoPath = await saveProfilePhoto(photo instanceof File ? photo : null, formData, user.id);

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
    if (photoPath) {
      await deleteProfilePhoto(photoPath, user.id).catch((cleanupError: unknown) => {
        console.error("Could not remove an unassigned child profile photo.", cleanupError);
      });
    }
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

  let newPhotoPath: string | null = null;
  try {
    const photo = formData.get("photo");
    newPhotoPath = await saveProfilePhoto(photo instanceof File ? photo : null, formData, user.id);

    await prisma.child.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        dateOfBirth: new Date(`${parsed.data.dateOfBirth}T00:00:00.000Z`),
        notes: parsed.data.notes,
        ...(newPhotoPath ? { photoPath: newPhotoPath } : {}),
      },
    });
  } catch (error) {
    if (newPhotoPath) {
      await deleteProfilePhoto(newPhotoPath, user.id).catch((cleanupError: unknown) => {
        console.error("Could not remove an unassigned replacement profile photo.", cleanupError);
      });
    }
    formError(`/children/${childId}/edit`, error instanceof Error ? error.message : "We could not update the child profile.");
  }

  if (newPhotoPath) {
    await deleteProfilePhoto(existing.photoPath, user.id);
  }

  revalidatePath("/", "layout");
  redirect(`/children/${childId}`);
}
