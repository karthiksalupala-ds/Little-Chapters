import Link from "next/link";
import { CircleHelp, Heart, Image as ImageIcon, ShieldCheck, UserRound } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export const instant = false;

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <AppShell active="settings" userName={user.name}>
      <header className="profiles-heading">
        <div><p className="eyebrow">Your account</p><h1 className="display">Settings.</h1><p className="supporting-page-intro">A clear view of your account and how your family memories are kept.</p></div>
      </header>
      <div className="settings-grid">
        <section aria-labelledby="settings-account-title" className="settings-card">
          <span className="settings-card-icon"><UserRound aria-hidden="true" size={19} /></span>
          <div><p className="eyebrow">Account profile</p><h2 id="settings-account-title">{user.name}</h2><p>{user.email}</p></div>
          <span className="settings-readonly">Signed in</span>
        </section>
        <section aria-labelledby="settings-privacy-title" className="settings-card settings-privacy-card">
          <span className="settings-card-icon"><ShieldCheck aria-hidden="true" size={19} /></span>
          <div><p className="eyebrow">Privacy</p><h2 id="settings-privacy-title">Private by default.</h2><p>Your child profiles, memories and stories are available only inside your signed-in family account. Sharing is always an action you choose.</p></div>
          <Heart aria-hidden="true" className="settings-privacy-heart" size={20} />
        </section>
        <section aria-labelledby="settings-library-title" className="settings-card">
          <span className="settings-card-icon"><ImageIcon aria-hidden="true" size={19} /></span>
          <div><p className="eyebrow">Your family space</p><h2 id="settings-library-title">Keep everything together.</h2><p>Manage profiles, revisit saved memories, or read how Little Chapters works.</p></div>
          <div className="settings-card-links">
            <Link href="/children">Manage profiles</Link>
            <Link href="/memories">View memories</Link>
          </div>
        </section>
        <Link className="settings-help-link" href="/help">
          <CircleHelp aria-hidden="true" size={20} />
          <span><strong>Need a hand?</strong><small>About Little Chapters and frequently asked questions</small></span>
        </Link>
      </div>
    </AppShell>
  );
}
