import Link from "next/link";
import { ArrowRight, BookHeart, CircleHelp, Heart, ShieldCheck } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export const instant = false;

const questions = [
  {
    question: "How do I add a memory?",
    answer: "Open Memories, choose Add memory, then save a photo, video, voice note or written moment to a child profile.",
  },
  {
    question: "Can an AI story be published automatically?",
    answer: "No. AI creates a draft from the memories you select. You can review and edit it, and only your approval enables narration.",
  },
  {
    question: "Who can see our family memories?",
    answer: "Your family space is private to your signed-in account. A memory is not made public by creating or editing it.",
  },
  {
    question: "Can I change a story after it is generated?",
    answer: "Yes. Review the title and story text before approving it. You stay in control of the final keepsake.",
  },
];

export default async function HelpPage() {
  const user = await requireUser();

  return (
    <AppShell active="help" userName={user.name}>
      <header className="profiles-heading">
        <div><p className="eyebrow">A little guidance</p><h1 className="display">About &amp; help.</h1><p className="supporting-page-intro">A private place to gather childhood moments and shape them into stories, one memory at a time.</p></div>
        <Link className="button button-secondary" href="/settings">Account settings<ArrowRight aria-hidden="true" size={16} /></Link>
      </header>
      <section aria-labelledby="about-title" className="about-feature-card">
        <span className="about-feature-icon"><BookHeart aria-hidden="true" size={23} /></span>
        <div><p className="eyebrow">The idea behind Little Chapters</p><h2 id="about-title">Small moments deserve a forever place.</h2><p>Save photos, videos, voice notes and written memories in a child&apos;s timeline. When you are ready, choose a few moments for an AI-assisted story and review it before it becomes a keepsake.</p></div>
        <Heart aria-hidden="true" className="about-feature-heart" size={24} />
      </section>
      <section aria-labelledby="faq-title" className="faq-section">
        <header><span className="faq-icon"><CircleHelp aria-hidden="true" size={19} /></span><div><p className="eyebrow">Here when you need us</p><h2 id="faq-title">Frequently asked questions.</h2></div></header>
        <div className="faq-list">
          {questions.map(({ question, answer }) => (
            <details className="faq-item" key={question}>
              <summary>{question}<span aria-hidden="true">+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <aside className="help-privacy-note"><ShieldCheck aria-hidden="true" size={17} /><span>Your memories stay private. AI drafts use only the memories you choose and always remain yours to review.</span></aside>
    </AppShell>
  );
}
