import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { Brand } from "@/components/brand";

export default function Home() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Brand />
        <nav aria-label="Account navigation" className="landing-nav-actions">
          <Link className="button button-quiet" href="/login">Log in</Link>
          <Link className="button button-primary" href="/register">Begin your story</Link>
        </nav>
      </header>
      <main className="landing-main">
        <section className="landing-hero">
          <div>
            <p className="eyebrow">Every little moment, a forever story</p>
            <h1 className="display landing-title">A childhood <em>held close.</em></h1>
            <p className="landing-copy">A calm, private home for the first words, ordinary Tuesdays, and every chapter you want to remember.</p>
            <div className="landing-actions">
              <Link className="button button-primary" href="/register">Create your family home <ArrowRight size={16} /></Link>
              <Link className="button button-secondary" href="/login">I&apos;m coming back</Link>
            </div>
            <Link className="landing-film-link" href="/living-memory-book">Experience the Living Memory Book <ArrowRight size={14} /></Link>
            <p className="landing-trust">Private by default · Made for growing families</p>
          </div>
          <div aria-hidden="true" className="memory-composition">
            <div className="memory-photo"><div className="memory-photo-fill" /></div>
            <div className="memory-note"><p>“Today she laughed until she hiccupped.”</p><span>saved as a little chapter</span></div>
          </div>
        </section>
        <section aria-label="What Little Chapters is for" className="landing-promises">
          <div className="landing-promise"><strong>Made for the ordinary</strong>The tiny moments deserve a place beside the milestones.</div>
          <div className="landing-promise"><strong>Private by default</strong>Your family&apos;s memories stay yours, with sharing on your terms.</div>
          <div className="landing-promise"><strong>Ready when you are</strong>Begin with one small story. The timeline grows with you.</div>
        </section>
      </main>
    </div>
  );
}
