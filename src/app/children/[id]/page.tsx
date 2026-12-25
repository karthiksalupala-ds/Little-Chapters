import Link from "next/link";
import Image from "next/image";
import { Pencil, UserRound } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { formatAge } from "@/lib/child-profile";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function ChildProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const child = await prisma.child.findFirst({ where: { id, ownerId: user.id } });
  if (!child) notFound();

  const dateOfBirth = child.dateOfBirth.toISOString().slice(0, 10);

  return (
    <AppShell active="profiles" userName={user.name}>
      <header className="profile-detail-heading"><div><p className="eyebrow">Child profile</p><h1 className="display">{child.name}</h1></div><Link className="button button-secondary" href={`/children/${child.id}/edit`}><Pencil aria-hidden="true" size={16} />Edit profile</Link></header>
      <section className="profile-detail-card">
        <div className="profile-detail-avatar">{child.photoPath ? <Image src={`/api/child-photo/${child.id}`} alt="" width={190} height={190} unoptimized /> : <UserRound aria-hidden="true" size={42} />}</div>
        <div className="profile-detail-info"><p>Age</p><strong>{formatAge(child.dateOfBirth)}</strong><p>Date of birth</p><strong>{new Date(`${dateOfBirth}T00:00:00.000Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</strong><p>About</p><span>{child.notes || "No description added yet."}</span></div>
      </section>
    </AppShell>
  );
}
