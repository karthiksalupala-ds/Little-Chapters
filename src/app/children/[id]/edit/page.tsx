import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ChildProfileForm } from "@/components/child-profile-form";
import { requireUser } from "@/lib/auth";
import { updateChildProfile } from "@/lib/child-actions";
import { prisma } from "@/lib/prisma";
import { getMediaStorageMode } from "@/lib/vercel-blob-storage";

export const instant = false;

type EditProfilePageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function EditChildProfilePage({ params, searchParams }: EditProfilePageProps) {
  const user = await requireUser();
  const { id } = await params;
  const { error } = await searchParams;
  const child = await prisma.child.findFirst({ where: { id, ownerId: user.id } });
  if (!child) notFound();

  const updateAction = updateChildProfile.bind(null, child.id);

  return (
    <AppShell active="profiles" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">Edit child profile</p><h1 className="display">{child.name}</h1></div><Link className="button button-secondary" href={`/children/${child.id}`}><ArrowLeft aria-hidden="true" size={16} />Back to profile</Link></header>
      <section className="profile-form-card profile-edit-card">
        <ChildProfileForm
          action={updateAction}
          error={error}
          submitLabel="Save changes"
          userId={user.id}
          storageMode={getMediaStorageMode()}
          childId={child.id}
          values={{
            name: child.name,
            dateOfBirth: child.dateOfBirth.toISOString().slice(0, 10),
            notes: child.notes ?? "",
            photoPath: child.photoPath,
          }}
        />
      </section>
    </AppShell>
  );
}
