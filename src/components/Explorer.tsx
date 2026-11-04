"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkSimple,
  CheckSquare,
  Code,
  FunnelSimple,
  GithubLogo,
  Globe,
  MagnifyingGlass,
  Rows,
  SquaresFour,
  Square,
  X,
} from "@phosphor-icons/react";
import { SPONSORS, SPONSOR_BY_ID, type SponsorId } from "@/lib/sponsors";
import type { EventInfo, Meta, ProjectSummary } from "@/lib/types";
import { applyFilters, DEFAULT_FILTERS, filtersFromParams, filtersToParams, sponsorWins, trackKey, type Filters, type Sort, type Status } from "@/lib/filter";
import { useShortlist } from "@/lib/shortlist";
import { AwardChip, FinalistBadge, Swatch } from "./Badges";
import { ProjectDrawer } from "./ProjectDrawer";

const STATUS: { id: Status; label: string; hint: string }[] = [
  { id: "all", label: "All", hint: "Finalists and allowlisted bounty winners" },
  { id: "finalists", label: "Finalists", hint: "Official ETHGlobal finalists" },
  { id: "winners", label: "Bounty winners", hint: "Won at least one prize from the 12 sponsors" },
  { id: "both", label: "Both", hint: "Finalist and allowlisted bounty winner" },
];

const SORTS: { id: Sort; label: string }[] = [
  { id: "newest", label: "Newest" },
  { id: "relevance", label: "Relevance" },
  { id: "finalists", label: "Finalists first" },
  { id: "wins", label: "Most sponsor prizes" },
];

function fmtDate(iso: string | null) {
  if (!iso) return "never";
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
}

export function Explorer({ projects, events, meta, initialQuery }: { projects: ProjectSummary[]; events: EventInfo[]; meta: Meta; initialQuery: string }) {
  const [f, setF] = useState<Filters>(() => filtersFromParams(new URLSearchParams(initialQuery)));
  const [view, setView] = useState<"table" | "cards">(() => (new URLSearchParams(initialQuery).get("view") === "cards" ? "cards" : "table"));
  const [openId, setOpenId] = useState<string | null>(() => new URLSearchParams(initialQuery).get("p"));
  const [sortTouched, setSortTouched] = useState(() => new URLSearchParams(initialQuery).has("sort"));
  const [ftsResult, setFtsResult] = useState<{ q: string; map: Map<string, number> } | null>(null);
  const [sheet, setSheet] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // state -> URL (shareable views)
  useEffect(() => {
    const sp = new URLSearchParams(filtersToParams(f));
    if (view === "cards") sp.set("view", "cards");
    if (openId) sp.set("p", openId);
    const s = sp.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  }, [f, openId, view]);

  // Server full-text search (FTS5) over descriptions and how-it's-made
  const dq = useDeferredValue(f.q.trim());
  useEffect(() => {
    if (dq.length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(dq)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((d: { results: { uuid: string; rank: number }[] }) => setFtsResult({ q: dq, map: new Map(d.results.map((r) => [r.uuid, r.rank])) }))
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [dq]);
  const fts = dq.length >= 2 && ftsResult?.q === dq ? ftsResult.map : null;
  const searching = f.q.trim().length >= 2 && ftsResult?.q !== f.q.trim();

  // keyboard
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const set = useCallback(<K extends keyof Filters>(k: K, v: Filters[K]) => setF((cur) => ({ ...cur, [k]: v })), []);
  const effective: Filters = useMemo(() => (f.q && !sortTouched && f.sort === "newest" ? { ...f, sort: "relevance" } : f), [f, sortTouched]);
  const results = useMemo(() => applyFilters(projects, effective, fts), [projects, effective, fts]);

  // Facet counts (each facet ignores its own selection)
  const facets = useMemo(() => {
    const noSponsor = applyFilters(projects, { ...effective, sponsors: [], tracks: [], finalistMentions: false }, fts);
    const sponsorCounts = new Map<string, number>();
    const trackCounts = new Map<string, { sponsorId: SponsorId; track: string; n: number }>();
    for (const p of noSponsor) {
      const seen = new Set<string>();
      for (const a of sponsorWins(p)) {
        if (!seen.has(a.sponsorId!)) sponsorCounts.set(a.sponsorId!, (sponsorCounts.get(a.sponsorId!) ?? 0) + 1);
        seen.add(a.sponsorId!);
        const k = trackKey(a.sponsorId!, a.track);
        const cur = trackCounts.get(k) ?? { sponsorId: a.sponsorId!, track: a.track ?? "(unnamed track)", n: 0 };
        cur.n++;
        trackCounts.set(k, cur);
      }
    }
    const noEvent = applyFilters(projects, { ...effective, events: [] }, fts);
    const eventCounts = new Map<string, number>();
    noEvent.forEach((p) => eventCounts.set(p.event, (eventCounts.get(p.event) ?? 0) + 1));
    const noStatus = applyFilters(projects, { ...effective, status: "all" }, fts);
    const statusCounts: Record<Status, number> = {
      all: noStatus.length,
      finalists: noStatus.filter((p) => p.isFinalist).length,
      winners: noStatus.filter((p) => sponsorWins(p).length > 0).length,
      both: noStatus.filter((p) => p.isFinalist && sponsorWins(p).length > 0).length,
    };
    return { sponsorCounts, trackCounts, eventCounts, statusCounts };
  }, [projects, effective, fts]);

  const years = useMemo(() => [...new Set(events.filter((e) => e.status === "finished" && (e.listingComplete || e.included > 0)).map((e) => e.year))].sort((a, b) => b - a), [events]);
  const yearEvents = events.filter((e) => e.status === "finished" && (f.year === "all" || e.year === f.year) && (e.included > 0 || e.listingComplete));
  const covered = events.filter((e) => e.listingComplete && e.status === "finished");
  const activeCount =
    (f.events.length ? 1 : 0) + (f.sponsors.length ? 1 : 0) + (f.tracks.length ? 1 : 0) + (f.status !== "all" ? 1 : 0) + (f.hasCode ? 1 : 0) + (f.hasDemo ? 1 : 0);

  const rail = (
    <FilterRail
      f={f}
      set={set}
      setF={setF}
      years={years}
      yearEvents={yearEvents}
      facets={facets}
      reset={() => setF({ ...DEFAULT_FILTERS, year: f.year, q: f.q })}
    />
  );

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="sticky top-12 hidden h-[calc(100vh-3rem)] w-[264px] shrink-0 overflow-y-auto border-r border-line bg-surface scroll-thin lg:block">{rail}</aside>

      {sheet && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button className="absolute inset-0 bg-black/30" aria-label="Close filters" onClick={() => setSheet(false)} />
          <div className="drawer-in absolute inset-y-0 left-0 w-[88vw] max-w-[320px] overflow-y-auto bg-surface shadow-[var(--shadow-pop)] scroll-thin">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="font-semibold">Filters</span>
              <button onClick={() => setSheet(false)} className="rounded p-1 text-muted hover:bg-surface-2" aria-label="Close filters">
                <X size={16} />
              </button>
            </div>
            {rail}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        {/* summary line */}
        <div className="border-b border-line px-4 pb-3 pt-4 sm:px-6">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="text-[19px] font-semibold tracking-[-0.015em]">
              {f.year === "all" ? "All years" : f.year} winners and finalists
            </h1>
            <p className="text-[12.5px] text-muted">
              <span className="tnum font-medium text-ink">{meta.total}</span> verified projects in the dataset,{" "}
              <span className="tnum">{meta.finalists}</span> finalists, <span className="tnum">{meta.bountyWinners}</span> allowlisted bounty winners across{" "}
              {covered.length} crawled events. Synced {fmtDate(meta.lastSync)}.{" "}
              <a href="/coverage" className="text-accent hover:underline">
                Coverage details
              </a>
            </p>
          </div>
        </div>

        {/* controls */}
        <div className="sticky top-12 z-20 flex flex-wrap items-center gap-2 border-b border-line bg-bg/95 px-4 py-2.5 backdrop-blur sm:px-6">
          <button
            onClick={() => setSheet(true)}
            className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[13px] lg:hidden"
          >
            <FunnelSimple size={15} /> Filters
            {activeCount > 0 && <span className="tnum rounded bg-accent-soft px-1 text-[11px] text-accent">{activeCount}</span>}
          </button>
          <label className="relative flex min-w-[200px] flex-1 items-center">
            <MagnifyingGlass size={15} className="pointer-events-none absolute left-2.5 text-faint" />
            <input
              ref={searchRef}
              value={f.q}
              onChange={(e) => set("q", e.target.value)}
              placeholder="Search names, descriptions, how it's made, tech…"
              aria-label="Search projects"
              className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-14 text-[13px] text-ink outline-none placeholder:text-faint focus:border-accent"
            />
            {f.q ? (
              <button onClick={() => set("q", "")} className="absolute right-2 rounded p-0.5 text-faint hover:text-ink" aria-label="Clear search">
                <X size={14} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 rounded border border-line px-1 text-[11px] text-faint">/</kbd>
            )}
          </label>
          <div className="flex items-center gap-2">
            <span className="tnum whitespace-nowrap text-[12.5px] text-muted" aria-live="polite">
              {searching ? "Searching…" : `${results.length} result${results.length === 1 ? "" : "s"}`}
            </span>
            <select
              value={effective.sort}
              onChange={(e) => {
                setSortTouched(true);
                set("sort", e.target.value as Sort);
              }}
              aria-label="Sort"
              className="h-8 rounded-md border border-line bg-surface px-2 text-[13px] text-ink"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="flex rounded-md border border-line bg-surface p-0.5" role="group" aria-label="View">
              {(["table", "cards"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-pressed={view === v}
                  className={`grid h-6 w-7 place-items-center rounded ${view === v ? "bg-surface-2 text-ink" : "text-faint hover:text-ink"}`}
                  title={v === "table" ? "Dense table" : "Cards"}
                >
                  {v === "table" ? <Rows size={15} /> : <SquaresFour size={15} />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* status tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-line px-4 sm:px-6 scroll-thin" role="tablist" aria-label="Status">
          {STATUS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={f.status === s.id}
              title={s.hint}
              onClick={() => set("status", s.id)}
              className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-[13px] ${
                f.status === s.id ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {s.label}
              <span className="tnum text-[11.5px] text-faint">{facets.statusCounts[s.id]}</span>
            </button>
          ))}
          {f.sponsors.length > 0 && f.status !== "winners" && (
            <span className="ml-auto hidden shrink-0 pl-3 text-[12px] text-faint md:inline">
              Sponsor filter shows prize winners{f.finalistMentions ? " + finalists that mention them" : "; finalist-only projects are hidden"}
            </span>
          )}
        </div>

        <ActiveChips f={f} setF={setF} events={events} />

        {projects.length === 0 ? (
          <Empty title="No data yet" body="The local database is empty. Run `npm run ingest:2026` to import verified 2026 projects from the official ETHGlobal showcase." />
        ) : results.length === 0 && searching ? (
          <div className="px-6 py-10 text-muted">Searching descriptions and build notes…</div>
        ) : results.length === 0 ? (
          <Empty
            title="No projects match these filters"
            body={f.year !== "all" ? `Try “All years” or clear some filters.` : "Clear some filters to widen the search."}
            action={{ label: "Clear filters", onClick: () => setF({ ...DEFAULT_FILTERS, year: f.year }) }}
          />
        ) : view === "table" ? (
          <ResultsTable key={`${results.length}:${results[0]?.uuid ?? ""}:${filtersToParams(effective)}`} rows={results} onOpen={setOpenId} openId={openId} highlight={f.sponsors} />
        ) : (
          <ResultsCards key={`${results.length}:${results[0]?.uuid ?? ""}:${filtersToParams(effective)}`} rows={results} onOpen={setOpenId} highlight={f.sponsors} />
        )}
      </main>

      {openId && <ProjectDrawer key={openId} uuid={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------- filter rail

type Facets = {
  sponsorCounts: Map<string, number>;
  trackCounts: Map<string, { sponsorId: SponsorId; track: string; n: number }>;
  eventCounts: Map<string, number>;
  statusCounts: Record<Status, number>;
};

function FilterRail({
  f,
  set,
  setF,
  years,
  yearEvents,
  facets,
  reset,
}: {
  f: Filters;
  set: <K extends keyof Filters>(k: K, v: Filters[K]) => void;
  setF: React.Dispatch<React.SetStateAction<Filters>>;
  years: number[];
  yearEvents: EventInfo[];
  facets: Facets;
  reset: () => void;
}) {
  const [trackQ, setTrackQ] = useState("");
  const toggle = <T extends string>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const tracks = [...facets.trackCounts.entries()]
    .filter(([, t]) => !f.sponsors.length || f.sponsors.includes(t.sponsorId))
    .filter(([, t]) => !trackQ || t.track.toLowerCase().includes(trackQ.toLowerCase()) || SPONSOR_BY_ID[t.sponsorId].name.toLowerCase().includes(trackQ.toLowerCase()))
    .sort((a, b) => b[1].n - a[1].n || a[1].track.localeCompare(b[1].track));
  const selectedTracks = f.tracks.filter((k) => !facets.trackCounts.has(k));

  return (
    <div className="space-y-5 px-4 py-4">
      <Section title="Year">
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Year">
          {[...years.slice(0, 2), "all" as const].map((y) => (
            <Seg key={y} on={f.year === y} onClick={() => setF((c) => ({ ...c, year: y, events: [] }))}>
              {y === "all" ? "All years" : y}
            </Seg>
          ))}
          {years.length > 2 && (
            <select
              aria-label="Other year"
              value={typeof f.year === "number" && !years.slice(0, 2).includes(f.year) ? f.year : ""}
              onChange={(e) => e.target.value && setF((c) => ({ ...c, year: Number(e.target.value), events: [] }))}
              className="h-7 rounded-md border border-line bg-surface px-1.5 text-[12.5px] text-muted"
            >
              <option value="">Earlier…</option>
              {years.slice(2).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
      </Section>

      <Section title="Sponsors" note="Prize wins only · 12 Mumbai sponsors" clear={f.sponsors.length ? () => setF((c) => ({ ...c, sponsors: [], tracks: [] })) : undefined}>
        <ul className="space-y-px">
          {SPONSORS.map((s) => {
            const n = facets.sponsorCounts.get(s.id) ?? 0;
            const on = f.sponsors.includes(s.id);
            return (
              <li key={s.id}>
                <Check on={on} onClick={() => set("sponsors", toggle(f.sponsors, s.id))} dim={!n && !on}>
                  <Swatch id={s.id} />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="tnum text-[11.5px] text-faint">{n}</span>
                </Check>
              </li>
            );
          })}
        </ul>
        {f.sponsors.length > 0 && (
          <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-[12.5px] text-muted hover:bg-surface-2">
            <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={f.finalistMentions} onChange={(e) => set("finalistMentions", e.target.checked)} />
            <span>Also show finalists whose write-up mentions these sponsors (mention, not a prize)</span>
          </label>
        )}
      </Section>

      <Section title="Prize track" clear={f.tracks.length ? () => set("tracks", []) : undefined}>
        <input
          value={trackQ}
          onChange={(e) => setTrackQ(e.target.value)}
          placeholder="Filter tracks"
          aria-label="Filter track list"
          className="mb-1.5 h-7 w-full rounded-md border border-line bg-surface px-2 text-[12.5px] outline-none placeholder:text-faint focus:border-accent"
        />
        <ul className="max-h-[260px] space-y-px overflow-y-auto pr-1 scroll-thin">
          {selectedTracks.map((k) => (
            <li key={k}>
              <Check on onClick={() => set("tracks", toggle(f.tracks, k))}>
                <span className="flex-1 truncate">{k.split("::")[1]}</span>
              </Check>
            </li>
          ))}
          {tracks.map(([k, t]) => (
            <li key={k}>
              <Check on={f.tracks.includes(k)} onClick={() => set("tracks", toggle(f.tracks, k))}>
                <Swatch id={t.sponsorId} />
                <span className="flex-1 truncate" title={`${SPONSOR_BY_ID[t.sponsorId].name} — ${t.track}`}>
                  {t.track}
                </span>
                <span className="tnum text-[11.5px] text-faint">{t.n}</span>
              </Check>
            </li>
          ))}
          {!tracks.length && !selectedTracks.length && <li className="px-1.5 py-1 text-[12.5px] text-faint">No tracks in this view</li>}
        </ul>
      </Section>

      <Section title="Event" clear={f.events.length ? () => set("events", []) : undefined}>
        <ul className="space-y-px">
          {yearEvents.map((e) => {
            const n = facets.eventCounts.get(e.slug) ?? 0;
            return (
              <li key={e.slug}>
                <Check on={f.events.includes(e.slug)} onClick={() => set("events", toggle(f.events, e.slug))} dim={!n}>
                  <span className="flex-1 truncate">{e.name.replace(/^ETHGlobal /, "")}</span>
                  {!e.listingComplete && <span className="text-[11px] text-warn" title="Not crawled yet">pending</span>}
                  <span className="tnum text-[11.5px] text-faint">{n}</span>
                </Check>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Links">
        <Check on={f.hasCode} onClick={() => set("hasCode", !f.hasCode)}>
          <Code size={14} className="text-muted" /> <span className="flex-1">Has source code</span>
        </Check>
        <Check on={f.hasDemo} onClick={() => set("hasDemo", !f.hasDemo)}>
          <Globe size={14} className="text-muted" /> <span className="flex-1">Has live demo</span>
        </Check>
      </Section>

      <button onClick={reset} className="text-[12.5px] text-muted hover:text-ink">
        Reset filters
      </button>
    </div>
  );
}

function Section({ title, note, clear, children }: { title: string; note?: string; clear?: () => void; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <h2 className="text-[12.5px] font-semibold text-ink">{title}</h2>
        {clear ? (
          <button onClick={clear} className="text-[11.5px] text-accent hover:underline">
            Clear
          </button>
        ) : (
          note && <span className="truncate text-[11px] text-faint">{note}</span>
        )}
      </div>
      {children}
    </section>
  );
}

function Seg({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`tnum h-7 rounded-md border px-2.5 text-[12.5px] ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink-2 hover:border-line-strong"}`}
    >
      {children}
    </button>
  );
}

function Check({ on, onClick, dim, children }: { on: boolean; onClick: () => void; dim?: boolean; children: React.ReactNode }) {
  return (
    <button
      role="checkbox"
      aria-checked={on}
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-md px-1.5 py-[5px] text-left text-[13px] hover:bg-surface-2 ${on ? "text-ink" : dim ? "text-faint" : "text-ink-2"}`}
    >
      {on ? <CheckSquare size={15} weight="fill" className="shrink-0 text-accent" /> : <Square size={15} className="shrink-0 text-line-strong" />}
      {children}
    </button>
  );
}

function ActiveChips({ f, setF, events }: { f: Filters; setF: React.Dispatch<React.SetStateAction<Filters>>; events: EventInfo[] }) {
  const chips: { key: string; label: React.ReactNode; remove: () => void }[] = [];
  f.sponsors.forEach((s) => chips.push({ key: "s" + s, label: <><Swatch id={s} /> {SPONSOR_BY_ID[s]?.name}</>, remove: () => setF((c) => ({ ...c, sponsors: c.sponsors.filter((x) => x !== s) })) }));
  f.tracks.forEach((t) => chips.push({ key: "t" + t, label: <>Track: {t.split("::")[1]}</>, remove: () => setF((c) => ({ ...c, tracks: c.tracks.filter((x) => x !== t) })) }));
  f.events.forEach((e) => chips.push({ key: "e" + e, label: events.find((x) => x.slug === e)?.name ?? e, remove: () => setF((c) => ({ ...c, events: c.events.filter((x) => x !== e) })) }));
  if (f.hasCode) chips.push({ key: "code", label: "Has code", remove: () => setF((c) => ({ ...c, hasCode: false })) });
  if (f.hasDemo) chips.push({ key: "demo", label: "Has demo", remove: () => setF((c) => ({ ...c, hasDemo: false })) });
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-2 sm:px-6">
      {chips.map((c) => (
        <span key={c.key} className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface py-0.5 pl-2 pr-1 text-[12px] text-ink-2">
          {c.label}
          <button onClick={c.remove} className="rounded p-0.5 text-faint hover:bg-surface-2 hover:text-ink" aria-label="Remove filter">
            <X size={11} />
          </button>
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- results

function sortAwards(p: ProjectSummary, highlight: string[]) {
  return sponsorWins(p).sort((a, b) => Number(highlight.includes(b.sponsorId!)) - Number(highlight.includes(a.sponsorId!)) || (a.rank ?? 9) - (b.rank ?? 9));
}

function LinkIcons({ p }: { p: ProjectSummary }) {
  return (
    <span className="flex items-center gap-0.5">
      {p.repo ? (
        <a href={p.repo} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-surface-2 hover:text-ink" title="Source code" aria-label={`${p.name} source code`}>
          <GithubLogo size={15} />
        </a>
      ) : (
        <span className="grid h-7 w-7 place-items-center text-line-strong" title="No source link published">
          <GithubLogo size={15} />
        </span>
      )}
      {p.demo ? (
        <a href={p.demo} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-surface-2 hover:text-ink" title="Live demo" aria-label={`${p.name} live demo`}>
          <Globe size={15} />
        </a>
      ) : (
        <span className="grid h-7 w-7 place-items-center text-line-strong" title="No demo link published">
          <Globe size={15} />
        </span>
      )}
    </span>
  );
}

function Bookmark({ id, name }: { id: string; name: string }) {
  const { has, toggle } = useShortlist();
  const on = has(id);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        toggle(id);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from shortlist` : `Add ${name} to shortlist`}
      className={`grid h-7 w-7 place-items-center rounded hover:bg-surface-2 ${on ? "text-accent" : "text-line-strong hover:text-muted"}`}
    >
      <BookmarkSimple size={15} weight={on ? "fill" : "regular"} />
    </button>
  );
}

const PAGE = 150;

function ResultsTable({ rows, onOpen, openId, highlight }: { rows: ProjectSummary[]; onOpen: (id: string) => void; openId: string | null; highlight: string[] }) {
  const [limit, setLimit] = useState(PAGE);
  return (
    <div>
      <table className="w-full table-fixed border-collapse text-left">
        <thead className="text-[11.5px] text-faint">
          <tr className="border-b border-line">
            <th className="w-9 py-2 pl-3 sm:pl-5" />
            <th className="py-2 pr-3 font-medium">Project</th>
            <th className="hidden w-[150px] py-2 pr-3 font-medium md:table-cell">Event</th>
            <th className="hidden w-[34%] py-2 pr-3 font-medium sm:table-cell">Verified awards</th>
            <th className="hidden w-[170px] py-2 pr-3 font-medium xl:table-cell">Detected tech</th>
            <th className="w-[68px] py-2 pr-3 font-medium sm:w-[72px]">
              <span className="sr-only">Links</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((p) => (
            <tr
              key={p.uuid}
              onClick={() => onOpen(p.uuid)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(p.uuid))}
              tabIndex={0}
              aria-label={`Open ${p.name}`}
              className={`group cursor-pointer border-b border-line align-top outline-none hover:bg-surface focus-visible:bg-accent-soft ${openId === p.uuid ? "bg-accent-soft" : ""}`}
            >
              <td className="py-2 pl-2 sm:pl-4">
                <Bookmark id={p.uuid} name={p.name} />
              </td>
              <td className="py-2.5 pr-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-semibold text-ink">{p.name}</span>
                  {p.isFinalist && <FinalistBadge />}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted">{p.tagline}</p>
                <div className="mt-1 text-[12px] text-faint md:hidden">{p.eventName}</div>
                <div className="mt-1.5 flex flex-wrap gap-1 sm:hidden">
                  {sortAwards(p, highlight).map((a, i) => (
                    <AwardChip key={i} a={a} />
                  ))}
                </div>
              </td>
              <td className="hidden py-2.5 pr-3 text-[12.5px] text-ink-2 md:table-cell">{p.eventName.replace(/^ETHGlobal /, "")}</td>
              <td className="hidden py-2.5 pr-3 sm:table-cell">
                <ul className="space-y-1">
                  {sortAwards(p, highlight).map((a, i) => (
                    <li key={i} className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
                      <AwardChip a={a} />
                      <span className="truncate text-muted" title={a.track ?? ""}>
                        {a.track}
                      </span>
                    </li>
                  ))}
                  {!sponsorWins(p).length && <li className="text-[12.5px] text-faint">No prize from the 12 sponsors</li>}
                </ul>
              </td>
              <td className="hidden py-2.5 pr-3 xl:table-cell">
                <div className="flex flex-wrap gap-1">
                  {p.techs.slice(0, 4).map((t) => (
                    <span key={t} className="rounded bg-surface-2 px-1.5 py-[1px] text-[11.5px] text-muted">
                      {t}
                    </span>
                  ))}
                  {p.techs.length > 4 && <span className="text-[11.5px] text-faint">+{p.techs.length - 4}</span>}
                </div>
              </td>
              <td className="py-2 pr-2">
                <LinkIcons p={p} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > limit && (
        <div className="flex justify-center py-5">
          <button onClick={() => setLimit((l) => l + PAGE)} className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] hover:border-line-strong">
            Show {Math.min(PAGE, rows.length - limit)} more of {rows.length - limit}
          </button>
        </div>
      )}
    </div>
  );
}

function ResultsCards({ rows, onOpen, highlight }: { rows: ProjectSummary[]; onOpen: (id: string) => void; highlight: string[] }) {
  const [limit, setLimit] = useState(90);
  return (
    <div className="p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {rows.slice(0, limit).map((p) => (
          <article
            key={p.uuid}
            onClick={() => onOpen(p.uuid)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(p.uuid))}
            tabIndex={0}
            aria-label={`Open ${p.name}`}
            className={`flex cursor-pointer flex-col rounded-lg border bg-surface p-4 outline-none hover:border-line-strong focus-visible:border-accent ${p.isFinalist ? "border-gold-line" : "border-line"}`}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-[15px] font-semibold tracking-[-0.01em]">{p.name}</h3>
                  {p.isFinalist && <FinalistBadge />}
                </div>
                <div className="mt-0.5 text-[12px] text-faint">{p.eventName}</div>
              </div>
              <Bookmark id={p.uuid} name={p.name} />
            </div>
            <p className="mt-2 line-clamp-3 text-[13px] text-muted">{p.tagline}</p>
            <ul className="mt-3 space-y-1">
              {sortAwards(p, highlight).map((a, i) => (
                <li key={i} className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
                  <AwardChip a={a} />
                  <span className="truncate text-muted">{a.track}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex items-end justify-between gap-2 pt-3">
              <div className="flex min-w-0 flex-wrap gap-1">
                {p.techs.slice(0, 3).map((t) => (
                  <span key={t} className="rounded bg-surface-2 px-1.5 py-[1px] text-[11.5px] text-muted">
                    {t}
                  </span>
                ))}
              </div>
              <LinkIcons p={p} />
            </div>
          </article>
        ))}
      </div>
      {rows.length > limit && (
        <div className="flex justify-center py-5">
          <button onClick={() => setLimit((l) => l + 90)} className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] hover:border-line-strong">
            Show more ({rows.length - limit} left)
          </button>
        </div>
      )}
    </div>
  );
}

function Empty({ title, body, action }: { title: string; body: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <p className="mt-1 text-muted">{body}</p>
      {action && (
        <button onClick={action.onClick} className="mt-4 rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] hover:border-line-strong">
          {action.label}
        </button>
      )}
    </div>
  );
}
