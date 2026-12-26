"use client";
/* eslint-disable @next/next/no-img-element -- editorial sample photography is intentionally used for the public introduction. */

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowRight, Mic, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

const photos = [
  { src: "/images/demo/demo-family-01.jpg", alt: "A family sharing a sunset by the water", label: "Together at the water's edge" },
  { src: "/images/demo/demo-family-02.jpg", alt: "A little photographer peeking through a toy camera", label: "A little photographer" },
  { src: "/images/demo/demo-family-03.jpg", alt: "A young child discovering color through finger painting", label: "Color on tiny fingers" },
  { src: "/images/demo/demo-family-04.jpg", alt: "A mother spending a quiet afternoon with her two young children", label: "Slow afternoons together" },
  { src: "/images/demo/demo-family-05.jpg", alt: "A baby exploring a wooden toy", label: "Curious little hands" },
  { src: "/images/demo/demo-family-06.jpg", alt: "A child building a colorful tower of blocks", label: "One tower at a time" },
  { src: "/images/demo/demo-family-09.jpg", alt: "Tiny newborn feet tucked into a soft blanket", label: "The tiniest details" },
  { src: "/images/demo/demo-family-10.jpg", alt: "A family gathering together at sunset", label: "A sunset with everyone" },
];
const openingPhotos = photos.slice(0, 4);
const momentsPhotos = photos.slice(3, 7);
const streamPhotos = [photos[4], photos[6], photos[2], photos[7]];
const timelinePhotos = [photos[0], photos[2], photos[5], photos[6]];

export function LivingMemoryBook() {
  const reducedMotion = useReducedMotion();
  const [activeScene, setActiveScene] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveScene(Number((visible.target as HTMLElement).dataset.scene));
      },
      { threshold: [0.45, 0.65] },
    );
    document.querySelectorAll<HTMLElement>("[data-lc-scene]").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  function goToScene(index: number) {
    document.querySelector<HTMLElement>(`[data-lc-scene="${index}"]`)?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <main className="lc-experience">
      <header className="lc-experience-header">
        <Link aria-label="Little Chapters home" className="brand lc-brand" href="/">
          <span aria-hidden="true" className="brand-mark">l</span><span>Little Chapters</span>
        </Link>
        <nav aria-label="Account navigation" className="lc-experience-nav">
          <button className="lc-skip" onClick={() => goToScene(8)} type="button">Skip introduction</button>
          <Link href="/login">Log in</Link>
          <Link className="lc-primary-button" href="/register">Begin your story <ArrowRight aria-hidden="true" size={15} /></Link>
        </nav>
      </header>

      <aside className="lc-progress" aria-label={`Scene ${activeScene + 1} of 9`}>
        <span className="lc-progress-count">{String(activeScene + 1).padStart(2, "0")} / 09</span>
        <div className="lc-progress-track">
          {Array.from({ length: 9 }).map((_, index) => (
            <button aria-label={`Go to scene ${index + 1}`} className={index === activeScene ? "active" : ""} key={index} onClick={() => goToScene(index)} type="button" />
          ))}
        </div>
      </aside>

      <section data-lc-scene="0" data-scene="0" className="lc-story-section lc-opening">
        <div aria-hidden="true" className="lc-atmosphere lc-atmosphere-one" />
        <div aria-hidden="true" className="lc-atmosphere lc-atmosphere-two" />
        <motion.div className="lc-opening-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.9 }}>
          <p className="lc-kicker">Little Chapters</p>
          <h1>A childhood<br /><em>held in motion.</em></h1>
          <p>Every little moment, a forever story.</p>
          <button className="lc-down-button" onClick={() => goToScene(1)} type="button"><ArrowDown aria-hidden="true" size={16} /> Enter the story</button>
        </motion.div>
        <div className="lc-opening-world" aria-label="An arrangement of sample family photographs">
          {openingPhotos.map((photo, index) => (
            <motion.figure className={`lc-floating-photo lc-floating-photo-${index + 1}`} key={photo.src} initial={{ opacity: 0, scale: 0.88, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 1.1, delay: reducedMotion ? 0 : 0.15 * index }}>
              <img alt={photo.alt} src={photo.src} /><figcaption>{photo.label}</figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      <section data-lc-scene="1" data-scene="1" className="lc-story-section lc-moments">
        <motion.div className="lc-section-copy" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Little moments</p><h2>The ordinary days<br /><em>can become precious.</em></h2><p>First smiles, first steps, birthdays and the moments between.</p>
        </motion.div>
        <div className="lc-moment-orbit" aria-label="Sample childhood moments">
          {momentsPhotos.map((photo, index) => (
            <motion.figure className={`lc-orbit-photo lc-orbit-photo-${index + 1}`} key={photo.src} initial={{ opacity: 0, y: 35, rotateZ: index % 2 ? 7 : -7 }} whileInView={{ opacity: 1, y: 0, rotateZ: index % 2 ? 3 : -3 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: reducedMotion ? 0 : 0.8, delay: reducedMotion ? 0 : index * 0.08 }}>
              <img alt={photo.alt} src={photo.src} /><figcaption>{photo.label}</figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      <section data-lc-scene="2" data-scene="2" className="lc-story-section lc-motion">
        <motion.div className="lc-section-copy lc-motion-copy" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Memories in motion</p><h2>One memory leads<br /><em>to another.</em></h2>
        </motion.div>
        <div className="lc-memory-stream" aria-label="Memories moving toward a family story">
          {streamPhotos.map((photo, index) => (
            <motion.figure className={`lc-stream-photo lc-stream-photo-${index + 1}`} key={photo.src} initial={{ opacity: 0, x: 80, scale: 0.92 }} whileInView={{ opacity: 1, x: 0, scale: 1 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: reducedMotion ? 0 : 0.85, delay: reducedMotion ? 0 : index * 0.12 }}>
              <img alt={photo.alt} src={photo.src} />
            </motion.figure>
          ))}
          <motion.div className="lc-voice-memory" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <Mic aria-hidden="true" size={16} /><span>Voice memory</span><i /><i /><i /><i /><i />
          </motion.div>
        </div>
      </section>

      <section data-lc-scene="3" data-scene="3" className="lc-story-section lc-timeline">
        <motion.div className="lc-section-copy lc-timeline-copy" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Every memory has a place</p><h2>Scattered moments become<br /><em>one childhood journey.</em></h2>
        </motion.div>
        <motion.div className="lc-timeline-demo" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: reducedMotion ? 0 : 0.9 }}>
          <div className="lc-timeline-line" />
          {timelinePhotos.map((photo, index) => (
            <div className={`lc-timeline-item lc-timeline-item-${index + 1}`} key={photo.src}><span className="lc-timeline-dot" /><img alt={photo.alt} src={photo.src} /><p>{photo.label}</p></div>
          ))}
        </motion.div>
      </section>

      <section data-lc-scene="4" data-scene="4" className="lc-story-section lc-milestones">
        <motion.div className="lc-section-copy" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Growing up</p><h2>The milestones that mark<br /><em>the years.</em></h2>
        </motion.div>
        <div className="lc-milestone-list" aria-label="Illustrative milestone types">
          {["First smile", "First steps", "First birthday", "New little chapters"].map((milestone, index) => (
            <motion.div className="lc-milestone" key={milestone} initial={{ opacity: 0, x: 25 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: reducedMotion ? 0 : 0.55, delay: reducedMotion ? 0 : index * 0.1 }}>
              <span>{String(index + 1).padStart(2, "0")}</span><strong>{milestone}</strong>
            </motion.div>
          ))}
        </div>
      </section>

      <section data-lc-scene="5" data-scene="5" className="lc-story-section lc-companion">
        <motion.div className="lc-section-copy lc-companion-copy" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Your memory companion</p><h2>A little help remembering<br /><em>what matters.</em></h2><p>Capture a voice note, find the words for a memory, or ask your AI companion for a little help.</p>
        </motion.div>
        <motion.div className="lc-companion-demo" initial={{ opacity: 0, scale: 0.94, y: 35 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: reducedMotion ? 0 : 0.8 }}>
          <div className="lc-companion-source"><img alt="Sample childhood photograph" src={photos[0].src} /><Mic aria-hidden="true" size={16} /><span>Voice note</span></div>
          <div className="lc-companion-arrow"><ArrowRight aria-hidden="true" size={18} /></div>
          <div className="lc-companion-result"><Sparkles aria-hidden="true" size={16} /><p>Memory suggestion</p><strong>Place in the family timeline</strong><span>Caption, date and milestone ideas</span></div>
        </motion.div>
      </section>

      <section data-lc-scene="6" data-scene="6" className="lc-story-section lc-stories">
        <motion.div className="lc-section-copy" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Stories that last</p><h2>Selected moments,<br /><em>beautifully retold.</em></h2>
        </motion.div>
        <motion.div className="lc-story-demo" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: reducedMotion ? 0 : 0.85 }}>
          <div className="lc-story-photo"><img alt="Sample childhood memory" src={photos[2].src} /></div>
          <article className="lc-story-page"><p>A parent-reviewed keepsake</p><h3>One small day,<br /><em>full of wonder.</em></h3><span>Made from the memories you choose</span></article>
        </motion.div>
      </section>

      <section data-lc-scene="7" data-scene="7" className="lc-story-section lc-private">
        <motion.div className="lc-section-copy lc-private-copy" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: reducedMotion ? 0 : 0.7 }}>
          <p className="lc-kicker">Your private family space</p><h2>Kept together.<br /><em>Shared only by choice.</em></h2>
        </motion.div>
        <motion.div className="lc-product-preview" initial={{ opacity: 0, y: 45, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: reducedMotion ? 0 : 0.9 }}>
          <aside><strong>Little Chapters</strong><span className="active">Home</span><span>Timeline</span><span>Milestones</span><span>Stories</span></aside>
          <div className="lc-product-content"><p>Mira&apos;s family timeline</p><h3>Little moments,<br />kept together.</h3><div className="lc-product-card"><img className="lc-product-thumb" src={photos[0].src} alt="" /><div><strong>A year of firsts</strong><p>Photos, notes and milestones in one place.</p></div><ArrowRight aria-hidden="true" size={17} /></div></div>
        </motion.div>
      </section>

      <section data-lc-scene="8" data-scene="8" className="lc-story-section lc-finale">
        <div aria-hidden="true" className="lc-finale-ring lc-finale-ring-one" />
        <div aria-hidden="true" className="lc-finale-ring lc-finale-ring-two" />
        <video className="lc-finale-video" autoPlay muted loop playsInline poster="/images/demo/demo-family-04.jpg">
          <source src="/little-chapters-finale.mp4" type="video/mp4" />
        </video>
        <motion.div className="lc-finale-copy" initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: reducedMotion ? 0 : 0.9 }}>
          <p className="lc-kicker">Little Chapters</p><h2>Every Little Moment<br /><em>Deserves a Forever Story.</em></h2>
          <div className="lc-finale-actions"><Link className="lc-primary-button lc-primary-button-large" href="/register">Begin your story <ArrowRight aria-hidden="true" size={17} /></Link><Link className="lc-secondary-button" href="/">Return home</Link></div>
        </motion.div>
      </section>

    </main>
  );
}
