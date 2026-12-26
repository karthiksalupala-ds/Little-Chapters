import Link from "next/link";
import { BookOpen, Sparkles } from "lucide-react";

export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link aria-label="Little Chapters home" className={`brand${inverted ? " brand-inverted" : ""}`} href="/">
      <span aria-hidden="true" className="brand-mark"><BookOpen size={17} strokeWidth={2.1} /><Sparkles className="brand-mark-sparkle" size={9} /></span>
      <span>Little Chapters</span>
    </Link>
  );
}
