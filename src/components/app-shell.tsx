import type { ReactNode } from "react";

import Link from "next/link";
import { Flag, House, Image as ImageIcon, LogOut, Sparkles, Users } from "lucide-react";

import { logoutAction } from "@/app/(auth)/actions";
import { AiCompanion } from "@/components/ai-companion";
import { Brand } from "@/components/brand";

type AppShellProps = {
  active: "home" | "begin" | "profiles" | "memories" | "milestones" | "stories";
  children: ReactNode;
  userName: string;
};

export function AppShell({ active, children, userName }: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Brand />
        <p className="nav-section-label">Your family</p>
        <nav aria-label="Primary navigation" className="nav-links">
          <Link className={`nav-link${active === "home" ? " nav-link-active" : ""}`} href="/dashboard"><House size={18} />Home</Link>
          <Link className={`nav-link${active === "profiles" ? " nav-link-active" : ""}`} href="/children"><Users size={18} />Profiles</Link>
          <Link className={`nav-link${active === "memories" ? " nav-link-active" : ""}`} href="/memories"><ImageIcon size={18} />Memories</Link>
          <Link className={`nav-link${active === "milestones" ? " nav-link-active" : ""}`} href="/milestones"><Flag size={18} />Milestones</Link>
          <Link className={`nav-link${active === "stories" ? " nav-link-active" : ""}`} href="/stories"><Sparkles size={18} />Stories</Link>
        </nav>
        <div className="sidebar-note"><strong>Private by default</strong>Only you can begin and manage your family&apos;s story.</div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <span className="child-context"><span className="child-context-dot" />Your family space</span>
          <div className="topbar-actions"><span className="account-name">{userName}</span><form action={logoutAction}><button className="logout-button" type="submit"><LogOut aria-hidden="true" size={16} /> <span className="sr-only">Log out</span></button></form></div>
        </header>
        <main className="app-content">{children}</main>
      </div>
      <AiCompanion />
    </div>
  );
}
