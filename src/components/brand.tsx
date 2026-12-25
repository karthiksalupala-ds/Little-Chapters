import Link from "next/link";

export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link aria-label="Little Chapters home" className={`brand${inverted ? " brand-inverted" : ""}`} href="/">
      <span aria-hidden="true" className="brand-mark">l</span>
      <span>Little Chapters</span>
    </Link>
  );
}
