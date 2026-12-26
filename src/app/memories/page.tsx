/* eslint-disable @next/next/no-img-element -- private memory media is served through an authenticated dynamic route. */
import Link from "next/link";
import { FileText, Image as ImageIcon, Mic2, Play, Plus } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

type MemoriesPageProps = {
  searchParams: Promise<{
    childId?: string;
    q?: string;
    type?: string;
    year?: string;
    month?: string;
    tag?: string;
    cursor?: string;
  }>;
};

export default async function MemoriesPage({ searchParams }: MemoriesPageProps) {
  const user = await requireUser();
  const { childId, q, type, year, month, tag, cursor } = await searchParams;
  const children = await prisma.child.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (children.length === 0) {
    return (
      <AppShell active="memories" userName={user.name}>
        <header className="profiles-heading"><div><p className="eyebrow">Family memories</p><h1 className="display">Your timeline.</h1></div></header>
        <section className="empty-state"><div className="empty-icon"><ImageIcon aria-hidden="true" size={21} /></div><h2>Create a child profile first.</h2><p>Memories belong to a child profile, so begin with one profile and then add its first memory.</p><Link className="button button-primary" href="/onboarding"><Plus aria-hidden="true" size={17} />Create child profile</Link></section>
      </AppShell>
    );
  }

  const selectedChild = children.find((child) => child.id === childId) ?? children[0];
  const search = q?.trim().slice(0, 100) ?? "";
  const memoryType = ["photo", "video", "voice", "written"].includes(type ?? "") ? type : undefined;
  const selectedYear = /^\d{4}$/.test(year ?? "") ? year : undefined;
  const selectedMonth = /^(0[1-9]|1[0-2])$/.test(month ?? "") ? month : undefined;
  const selectedTag = tag?.trim().slice(0, 30) || undefined;

  const startDate = selectedYear
    ? new Date(`${selectedYear}-${selectedMonth ?? "01"}-01T00:00:00.000Z`)
    : undefined;
  const endDate = selectedYear
    ? selectedMonth
      ? new Date(Date.UTC(Number(selectedYear), Number(selectedMonth), 1))
      : new Date(`${Number(selectedYear) + 1}-01-01T00:00:00.000Z`)
    : undefined;

  const allChildMemories = await prisma.memory.findMany({
    where: { childId: selectedChild.id, child: { ownerId: user.id } },
    orderBy: [{ capturedAt: "desc" }, { id: "desc" }],
  });

  const availableYears = [...new Set(allChildMemories.map((memory) => memory.capturedAt.getUTCFullYear()))]
    .sort((a, b) => b - a);
  const availableTags = [...new Set(allChildMemories.flatMap((memory) => {
    try { return JSON.parse(memory.tags) as string[]; } catch { return []; }
  }))].sort((a, b) => a.localeCompare(b)).slice(0, 50);

  let memories = allChildMemories.filter((memory) => {
    if (memoryType && memory.type !== memoryType) return false;
    if (startDate && endDate && (memory.capturedAt < startDate || memory.capturedAt >= endDate)) return false;
    if (search) {
      const haystack = `${memory.title} ${memory.body}`.toLowerCase();
      if (!haystack.includes(search.toLowerCase())) return false;
    }
    if (selectedTag) {
      try {
        const tags = JSON.parse(memory.tags) as string[];
        if (!tags.some((item) => item.toLowerCase() === selectedTag.toLowerCase())) return false;
      } catch {
        return false;
      }
    }
    return true;
  });

  const cursorIndex = cursor ? memories.findIndex((memory) => memory.id === cursor) : -1;
  if (cursorIndex >= 0) memories = memories.slice(cursorIndex + 1);
  else if (cursor) memories = [];
  const pageSize = 24;
  const hasMore = memories.length > pageSize;
  const timelineMemories = memories.slice(0, pageSize);
  const nextCursor = hasMore ? timelineMemories[timelineMemories.length - 1]?.id : undefined;

  const groupedMemories = new Map<string, typeof timelineMemories>();
  for (const memory of timelineMemories) {
    const key = `${memory.capturedAt.getUTCFullYear()}-${String(memory.capturedAt.getUTCMonth() + 1).padStart(2, "0")}`;
    groupedMemories.set(key, [...(groupedMemories.get(key) ?? []), memory]);
  }

  const filterQuery = new URLSearchParams();
  if (childId) filterQuery.set("childId", selectedChild.id);
  if (q) filterQuery.set("q", q);
  if (memoryType) filterQuery.set("type", memoryType);
  if (selectedYear) filterQuery.set("year", selectedYear);
  if (selectedMonth) filterQuery.set("month", selectedMonth);
  if (selectedTag) filterQuery.set("tag", selectedTag);
  const nextFilterQuery = new URLSearchParams(filterQuery);
  if (nextCursor) nextFilterQuery.set("cursor", nextCursor);

  return (
    <AppShell active="memories" userName={user.name}>
      <header className="profiles-heading"><div><p className="eyebrow">Family memories</p><h1 className="display">{selectedChild.name}&apos;s timeline.</h1></div><Link className="button button-primary" href={`/memories/new?childId=${selectedChild.id}`}><Plus aria-hidden="true" size={17} />Add memory</Link></header>
      <form className="timeline-filters" action="/memories" method="get">
        {children.length === 1 ? <input type="hidden" name="childId" value={selectedChild.id} /> : null}
        <div className="timeline-search"><label htmlFor="q">Search</label><input id="q" name="q" type="search" defaultValue={q ?? ""} placeholder="Search memories" /></div>
        {children.length > 1 ? (
          <div className="timeline-filter-field"><label htmlFor="childId">Child</label><select id="childId" name="childId" defaultValue={selectedChild.id}>{children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}</select></div>
        ) : null}
        <div className="timeline-filter-field"><label htmlFor="type">Type</label><select id="type" name="type" defaultValue={memoryType ?? ""}><option value="">All types</option><option value="photo">Photos</option><option value="video">Videos</option><option value="voice">Voice</option><option value="written">Written</option></select></div>
        <div className="timeline-filter-field"><label htmlFor="year">Year</label><select id="year" name="year" defaultValue={selectedYear ?? ""}><option value="">All years</option>{availableYears.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
        <div className="timeline-filter-field"><label htmlFor="month">Month</label><select id="month" name="month" defaultValue={selectedMonth ?? ""}><option value="">All months</option>{["January","February","March","April","May","June","July","August","September","October","November","December"].map((item, index) => <option key={item} value={String(index + 1).padStart(2, "0")}>{item}</option>)}</select></div>
        <div className="timeline-filter-field"><label htmlFor="tag">Tag</label><select id="tag" name="tag" defaultValue={selectedTag ?? ""}><option value="">All tags</option>{availableTags.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
        <button className="timeline-filter-button" type="submit">Apply</button>
      </form>

      {(q || memoryType || selectedYear || selectedMonth || selectedTag) ? (
        <div className="timeline-active-summary">
          <span>{memories.length} {memories.length === 1 ? "memory" : "memories"} found</span>
          <Link href={`/memories?childId=${selectedChild.id}`}>Clear filters</Link>
        </div>
      ) : null}

      {timelineMemories.length === 0 ? (
        memories.length === 0 && allChildMemories.length === 0 ? (
          <section className="empty-state"><div className="empty-icon"><ImageIcon aria-hidden="true" size={21} /></div><h2>The timeline is waiting.</h2><p>Save {selectedChild.name}&apos;s first photo, video, voice recording or written memory.</p><Link className="button button-primary" href={`/memories/new?childId=${selectedChild.id}`}><Plus aria-hidden="true" size={17} />Add the first memory</Link></section>
        ) : (
          <section className="empty-state timeline-no-results"><h2>No matching memories.</h2><p>Try clearing a filter or changing the search.</p><Link className="button button-secondary" href={`/memories?childId=${selectedChild.id}`}>Clear filters</Link></section>
        )
      ) : (
        <div className="memory-timeline">
          {[...groupedMemories.entries()].map(([key, monthMemories]) => {
            const [year, monthNumber] = key.split("-");
            const monthLabel = new Date(Date.UTC(Number(year), Number(monthNumber) - 1, 1))
              .toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
            return (
              <section className="timeline-month" key={key} aria-labelledby={`timeline-${key}`}>
                <header className="timeline-month-heading"><span>{monthLabel}</span><small>{monthMemories.length} {monthMemories.length === 1 ? "memory" : "memories"}</small></header>
                <div className="memory-grid">
                  {monthMemories.map((memory) => {
                    const detailQuery = filterQuery.toString();
                    return (
                      <Link className={`memory-card memory-card-${memory.type}`} href={`/memories/${memory.id}${detailQuery ? `?from=${encodeURIComponent(`/memories?${detailQuery}`)}` : ""}`} key={memory.id}>
                        {memory.type === "photo" && memory.mediaPath ? (
                          <div className="memory-card-media"><img src={`/api/media/${memory.id}`} alt="" loading="lazy" /></div>
                        ) : memory.type === "video" && memory.mediaPath ? (
                          <div className="memory-card-media memory-card-video">
                            <video src={`/api/media/${memory.id}`} muted playsInline preload="metadata" aria-hidden="true" />
                            <span className="memory-video-play"><Play aria-hidden="true" size={17} fill="currentColor" /></span>
                          </div>
                        ) : (
                          <div className={`memory-card-kind memory-card-kind-${memory.type}`}>
                            {memory.type === "voice" ? <Mic2 aria-hidden="true" size={25} /> : <FileText aria-hidden="true" size={25} />}
                            <span>{memory.type}</span>
                          </div>
                        )}
                        <div className="memory-card-content">
                          <p>{memory.capturedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</p>
                          <h2>{memory.title}</h2>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {hasMore && nextCursor ? (
            <Link className="timeline-load-more" href={`/memories?${nextFilterQuery.toString()}`}>Load more memories</Link>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
