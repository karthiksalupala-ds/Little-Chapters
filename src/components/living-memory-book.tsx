"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpen, Captions, ChevronRight, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useState } from "react";

const captions = [
  "Childhood is made of little moments.",
  "First smiles. Tiny footsteps. Ordinary days that become unforgettable.",
  "Little Chapters gives every memory a place to belong.",
  "Every little moment deserves a forever story.",
];

export function LivingMemoryBook() {
  const reducedMotion = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [scene, setScene] = useState(0);
  const [captionsOpen, setCaptionsOpen] = useState(false);
  const [soundNotice, setSoundNotice] = useState(false);

  const begin = () => {
    setStarted(true);
    setScene(0);
  };
  const nextScene = () => setScene((value) => Math.min(value + 1, captions.length - 1));
  const skip = () => setScene(captions.length - 1);
  const replay = () => {
    setStarted(false);
    setScene(0);
    window.setTimeout(begin, 120);
  };

  return (
    <main className={`memory-film${started ? " memory-film-started" : ""}`}>
      <header className="film-header">
        <Link className="brand film-brand" href="/"><span aria-hidden="true" className="brand-mark">l</span><span>Little Chapters</span></Link>
        <div className="film-controls">
          {started ? <button className="film-icon-button" onClick={replay} type="button"><RotateCcw aria-hidden="true" size={17} /><span>Replay</span></button> : null}
          <button aria-expanded={captionsOpen} className="film-icon-button" onClick={() => setCaptionsOpen((value) => !value)} type="button"><Captions aria-hidden="true" size={18} /><span>Captions</span></button>
          <button aria-describedby="sound-status" className="film-icon-button" onClick={() => setSoundNotice(true)} type="button"><VolumeX aria-hidden="true" size={18} /><span>Sound</span></button>
        </div>
      </header>

      <AnimatePresence>
        {captionsOpen ? <motion.aside animate={{ opacity: 1, y: 0 }} className="captions-panel" exit={{ opacity: 0, y: -8 }} initial={{ opacity: 0, y: -8 }}><div><p className="eyebrow">Accessible transcript</p><ol>{captions.map((caption, index) => <li key={caption}>{index + 1}. {caption}</li>)}</ol></div><button aria-label="Close captions" className="film-close" onClick={() => setCaptionsOpen(false)} type="button"><X size={18} /></button></motion.aside> : null}
      </AnimatePresence>

      <section className="film-stage" aria-label="The Living Memory Book introduction">
        <div className="film-light film-light-one" /><div className="film-light film-light-two" />
        <motion.div animate={started ? { opacity: 1, y: 0 } : { opacity: 1, y: 12 }} className="film-intro" initial={false}>
          {!started ? <><p className="eyebrow">An introduction to Little Chapters</p><h1 className="display">The Living<br /><em>Memory Book.</em></h1><p>A quiet film about the days a family never wants to lose.</p><button className="button button-primary film-begin" onClick={begin} type="button"><BookOpen aria-hidden="true" size={17} />Begin the story</button><span className="film-a11y">Sound is optional. Captions are available.</span></> : null}
        </motion.div>

        <motion.div animate={started ? { opacity: 1, rotateX: reducedMotion ? 0 : -5, scale: 1 } : { opacity: 0.35, rotateX: 0, scale: 0.92 }} className={`memory-book memory-book-scene-${scene}`} initial={false} transition={{ duration: reducedMotion ? 0.1 : 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <div className="book-spine" /><div className="book-cover"><span>Little Chapters</span></div>
          <div className="book-pages">
            <motion.div animate={started && scene > 0 ? { rotateY: -162 } : { rotateY: 0 }} className="book-page book-page-left" transition={{ duration: reducedMotion ? 0.1 : 1.1, ease: [0.25, 0.8, 0.3, 1] }}><div className="paper-grain" /><p className="page-date">THE BEGINNING</p><p className="page-script">A little life,<br />beautifully unfolding.</p><span className="page-number">01</span></motion.div>
            <motion.div animate={started ? { rotateY: 0, x: 0 } : { rotateY: -8, x: -10 }} className="book-page book-page-right" transition={{ duration: reducedMotion ? 0.1 : 0.7 }}><div className="paper-grain" /><div className="memory-photo-frame memory-photo-one"><span>first light</span></div><div className="memory-photo-frame memory-photo-two"><span>small steps</span></div><p className="page-note">Keep the firsts.<br />Keep the in-betweens.</p><span className="page-number">02</span></motion.div>
          </div>
        </motion.div>

        {started ? <motion.div animate={{ opacity: 1, y: 0 }} className="film-narrative" initial={{ opacity: 0, y: 16 }} transition={{ delay: reducedMotion ? 0 : 0.45 }}><p className="eyebrow">Chapter {String(scene + 1).padStart(2, "0")}</p><p className="film-line">{captions[scene]}</p>{scene < captions.length - 1 ? <button className="film-next" onClick={nextScene} type="button">Continue <ChevronRight aria-hidden="true" size={17} /></button> : <div className="film-final-actions"><Link className="button button-primary" href="/register">Begin your family&apos;s story</Link><Link className="button button-secondary" href="/">Explore quietly</Link></div>}<button className="film-skip" onClick={skip} type="button">Skip introduction</button></motion.div> : null}
      </section>

      <AnimatePresence>{soundNotice ? <motion.div animate={{ opacity: 1, y: 0 }} className="sound-notice" exit={{ opacity: 0, y: 10 }} initial={{ opacity: 0, y: 10 }} role="status"><Volume2 aria-hidden="true" size={18} /><span id="sound-status">Narration and sound design will be available after a real audio master is approved. This introduction plays silently by design.</span><button aria-label="Dismiss sound notice" onClick={() => setSoundNotice(false)} type="button"><X size={16} /></button></motion.div> : null}</AnimatePresence>
    </main>
  );
}
