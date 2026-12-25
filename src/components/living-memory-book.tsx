"use client";
/* eslint-disable @next/next/no-img-element -- editorial images are intentional visual material in this product introduction. */

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Captions, Pause, Play, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

const scenes = [
  { eyebrow: "Little Chapters", title: <>Childhood,<br /><em>held in motion.</em></>, copy: "A private, living home for the moments that disappear too quickly.", chapter: "01 / Capture", mainImage: "https://images.unsplash.com/photo-1758598737882-4d6d61886bde?auto=format&fit=crop&fm=jpg&q=85&w=1200", sideImage: "https://images.unsplash.com/photo-1763013259109-098bf7856e08?auto=format&fit=crop&fm=jpg&q=85&w=1200", mainAlt: "A parent and child drawing together", sideAlt: "A toddler taking first steps", caption: "colour outside the lines", date: "APR 07", sideCaption: "first steps", voiceTitle: "Voice note", voiceTime: "00:18", voiceQuote: "Look what I made!", timelineLabel: "TODAY", timelineTitle: "First picture for the fridge", timelineCopy: "Saved to Maya's timeline", story: <>A new world,<br />drawn in crayon.</> },
  { eyebrow: "Your family timeline", title: <>Every little thing<br /><em>finds its place.</em></>, copy: "Photos, voice notes, and milestones become one gentle story — in the order life happened.", chapter: "02 / Remember", mainImage: "https://images.unsplash.com/photo-1723750592050-e973050b6ee1?auto=format&fit=crop&fm=jpg&q=85&w=1200", sideImage: "https://images.unsplash.com/photo-1758598737955-7c8a9556706a?auto=format&fit=crop&fm=jpg&q=85&w=1200", mainAlt: "A child running happily through a field", sideAlt: "A parent and child playing together", caption: "race you to the gate", date: "MAY 23", sideCaption: "Saturday play", voiceTitle: "Outdoor laugh", voiceTime: "00:11", voiceQuote: "Again, again!", timelineLabel: "MAY 23", timelineTitle: "The longest summer evening", timelineCopy: "Added to the family timeline", story: <>A small day,<br />full of running.</> },
  { eyebrow: "A story that grows", title: <>Not just stored.<br /><em>Kept close.</em></>, copy: "Let Little Chapters turn the memories you save into stories your family can return to.", chapter: "03 / Keep", mainImage: "https://images.unsplash.com/photo-1779199731329-0fa2938faf08?auto=format&fit=crop&fm=jpg&q=85&w=1200", sideImage: "https://images.unsplash.com/photo-1758598737882-4d6d61886bde?auto=format&fit=crop&fm=jpg&q=85&w=1200", mainAlt: "Children running in sunlight", sideAlt: "A parent and child drawing together", caption: "the kind of afternoon you replay", date: "AUG 12", sideCaption: "a quiet morning", voiceTitle: "Birthday wish", voiceTime: "00:09", voiceQuote: "Make a wish!", timelineLabel: "AUG 12", timelineTitle: "A day worth retelling", timelineCopy: "Ready for a birthday story", story: <>One ordinary afternoon,<br />beautifully remembered.</> },
];

export function LivingMemoryBook() {
  const reducedMotion = useReducedMotion();
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [captionsOpen, setCaptionsOpen] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const active = scenes[scene];

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const timer = window.setInterval(() => setScene((current) => (current + 1) % scenes.length), 5200);
    return () => window.clearInterval(timer);
  }, [playing, reducedMotion]);

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (reducedMotion) return;
    const box = event.currentTarget.getBoundingClientRect();
    setTilt({ x: ((event.clientY - box.top) / box.height - 0.5) * -7, y: ((event.clientX - box.left) / box.width - 0.5) * 10 });
  }

  return <main className={`memory-film memory-film-v2 scene-${scene}`}>
    <header className="cinema-header">
      <Link aria-label="Little Chapters home" className="brand cinema-brand" href="/"><span aria-hidden="true" className="brand-mark">l</span><span>Little Chapters</span></Link>
      <nav aria-label="Account navigation" className="cinema-nav"><Link href="/login">Log in</Link><Link className="cinema-primary" href="/register">Begin your story <ArrowRight aria-hidden="true" size={15} /></Link></nav>
    </header>
    <section className="cinema-stage" onPointerLeave={() => setTilt({ x: 0, y: 0 })} onPointerMove={handlePointerMove}>
      <div aria-hidden="true" className="cinema-noise" /><div aria-hidden="true" className="cinema-glow cinema-glow-one" /><div aria-hidden="true" className="cinema-glow cinema-glow-two" />
      <div className="cinema-copy"><motion.p animate={{ opacity: 1, y: 0 }} className="eyebrow" initial={{ opacity: 0, y: 10 }} key={active.eyebrow}>{active.eyebrow}</motion.p><motion.h1 animate={{ opacity: 1, y: 0 }} className="display" initial={{ opacity: 0, y: 16 }} key={active.chapter}>{active.title}</motion.h1><motion.p animate={{ opacity: 1, y: 0 }} className="cinema-description" initial={{ opacity: 0, y: 10 }} key={active.copy}>{active.copy}</motion.p><div className="cinema-actions"><Link className="cinema-primary cinema-large" href="/register">Start preserving <ArrowRight aria-hidden="true" size={17} /></Link><button className="cinema-quiet" onClick={() => setPlaying((value) => !value)} type="button">{playing ? <Pause aria-hidden="true" size={15} /> : <Play aria-hidden="true" size={15} />}{playing ? "Pause film" : "Play film"}</button></div></div>
      <motion.div animate={{ rotateX: reducedMotion ? 0 : tilt.x, rotateY: reducedMotion ? 0 : tilt.y, x: scene === 1 ? -18 : 0 }} className="memory-universe" initial={false} transition={{ type: "spring", stiffness: 85, damping: 17 }}>
        <div className="universe-shadow" /><motion.div animate={{ rotateZ: scene === 2 ? -3 : 2, y: scene === 1 ? -12 : 0 }} className="memory-frame memory-frame-main" transition={{ type: "spring", stiffness: 80, damping: 16 }}><img alt={active.mainAlt} src={active.mainImage} /><div className="frame-vignette" /><span className="frame-caption">{active.caption}</span><span className="frame-date">{active.date}</span></motion.div>
        <motion.div animate={{ rotateZ: scene === 1 ? 6 : -5, x: scene === 2 ? 22 : 0 }} className="memory-frame memory-frame-small" transition={{ type: "spring", stiffness: 80, damping: 16 }}><img alt={active.sideAlt} src={active.sideImage} /><span>{active.sideCaption}</span></motion.div>
        <motion.div animate={{ opacity: scene === 0 ? 1 : .6, x: scene === 1 ? -24 : 0, y: scene === 2 ? 18 : 0 }} className="memory-chip memory-chip-voice"><div className="chip-top"><span className="chip-pulse" />{active.voiceTitle} <b>{active.voiceTime}</b></div><div className="waveform"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><small>&ldquo;{active.voiceQuote}&rdquo;</small></motion.div>
        <motion.div animate={{ opacity: scene === 1 ? 1 : .76, x: scene === 2 ? 20 : 0, y: scene === 0 ? -12 : 0 }} className="memory-chip memory-chip-timeline"><span className="chip-eyebrow">{active.timelineLabel}</span><strong>{active.timelineTitle}</strong><p>{active.timelineCopy}</p><div className="timeline-line"><i /><i /><i /></div></motion.div>
        <motion.div animate={{ opacity: scene === 2 ? 1 : .64, rotateZ: scene === 2 ? 0 : 4 }} className="memory-chip memory-chip-story"><Sparkles aria-hidden="true" size={15} /><p>{active.story}</p><span>Made from your memories</span></motion.div>
      </motion.div>
      <div className="cinema-progress" aria-label={`Scene ${scene + 1} of ${scenes.length}`}><span>{active.chapter}</span><div className="progress-dots">{scenes.map((item, index) => <button aria-label={`Show ${item.chapter}`} className={index === scene ? "active" : ""} key={item.chapter} onClick={() => setScene(index)} type="button" />)}</div></div>
      <button aria-expanded={captionsOpen} className="cinema-transcript-toggle" onClick={() => setCaptionsOpen((value) => !value)} type="button"><Captions aria-hidden="true" size={16} /> Captions</button>
      {captionsOpen ? <aside className="cinema-transcript"><strong>Introduction transcript</strong><p>Childhood is made of little moments. Little Chapters gives photos, voice notes, and milestones a private place to become a family story.</p></aside> : null}
    </section>
  </main>;
}
