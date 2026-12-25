import Link from "next/link";
import Image from "next/image";
import { Plus, UserRound } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { formatAge } from "@/lib/child-profile";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function ChildProfilesPage() {
  const user = await requireUser();
  const children = await prisma.child.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return (
    <AppShell active="profiles" userName={user.name}>
      <header className="profiles-heading"><div><p className="eyebrow">Your family</p><h1 className="display">Child profiles.</h1></div><Link className="button button-primary" href="/onboarding"><Plus aria-hidden="true" size={17} />Add child</Link></header>
      {children.length === 0 ? (
        <section className="empty-state"><div className="empty-icon"><UserRound aria-hidden="true" size={21} /></div><h2>No profiles yet.</h2><p>Create the first private profile to begin the family&apos;s story.</p><Link className="button button-primary" href="/onboarding"><Plus aria-hidden="true" size={17} />Create child profile</Link></section>
      ) : (
        <div className="profile-grid">
          {children.map((child) => (
            <Link className="profile-card" href={`/children/${child.id}`} key={child.id}>
              <div className="profile-card-avatar">{child.photoPath ? <Image src={`/api/child-photo/${child.id}`} alt="" width={68} height={68} unoptimized /> : <UserRound aria-hidden="true" size={28} />}</div>
              <div><h2>{child.name}</h2><p>{formatAge(child.dateOfBirth)}</p>{child.notes ? <span>{child.notes}</span> : null}</div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
