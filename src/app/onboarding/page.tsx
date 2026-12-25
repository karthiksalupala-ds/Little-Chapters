import { Compass } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export const instant = false;

export default async function OnboardingPage() {
  const user = await requireUser();

  return (
    <AppShell active="begin" userName={user.name}>
      <header className="page-heading"><p className="eyebrow">Begin a family story</p><h1 className="display">A gentle start.</h1><p>Next, you&apos;ll create a private child profile. It will become the home for every memory and milestone you choose to keep.</p></header>
      <section aria-labelledby="onboarding-next-title" className="empty-state"><div className="empty-icon"><Compass aria-hidden="true" size={21} /></div><h2 id="onboarding-next-title">Child profiles come next.</h2><p>This introduction is ready. The profile form and real family data will be added in the next approved phase.</p></section>
    </AppShell>
  );
}
