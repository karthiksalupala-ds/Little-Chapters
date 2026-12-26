import type { ReactNode } from "react";

import Link from "next/link";
import { CircleHelp, Flag, House, Image as ImageIcon, LogOut, Settings2, Sparkles, Users } from "lucide-react";

import { logoutAction } from "@/app/(auth)/actions";
import { AiCompanion } from "@/components/ai-companion";
import { Brand } from "@/components/brand";
import { VoiceAssistantProvider } from "@/components/voice-assistant";

type AppShellProps = {
  active: "home" | "begin" | "profiles" | "memories" | "milestones" | "stories" | "settings" | "help";
  children: ReactNode;
  userName: string;
};

export function AppShell({ active, children, userName }: AppShellProps) {
  const mobileLinks = [
    { href: "/dashboard", label: "Home", active: active === "home", Icon: House },
    { href: "/children", label: "Profiles", active: active === "profiles", Icon: Users },
    { href: "/memories", label: "Memories", active: active === "memories", Icon: ImageIcon },
    { href: "/milestones", label: "Milestones", active: active === "milestones", Icon: Flag },
    { href: "/stories", label: "Stories", active: active === "stories", Icon: Sparkles },
    { href: "/settings", label: "More", active: active === "settings" || active === "help", Icon: Settings2 },
  ];

  return (
    <VoiceAssistantProvider>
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
          <p className="nav-section-label nav-section-label-secondary">More</p>
          <nav aria-label="Account navigation" className="nav-links">
            <Link className={`nav-link${active === "settings" ? " nav-link-active" : ""}`} href="/settings"><Settings2 size={18} />Settings</Link>
            <Link className={`nav-link${active === "help" ? " nav-link-active" : ""}`} href="/help"><CircleHelp size={18} />Help &amp; FAQ</Link>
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
        <nav aria-label="Mobile primary navigation" className="mobile-nav">
          {mobileLinks.map(({ href, label, active: isActive, Icon }) => (
            <Link aria-current={isActive ? "page" : undefined} className={`mobile-nav-link${isActive ? " mobile-nav-link-active" : ""}`} href={href} key={href}>
              <Icon aria-hidden="true" size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <AiCompanion />
      </div>
    </VoiceAssistantProvider>
  );
}
