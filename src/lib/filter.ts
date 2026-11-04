import type { SponsorId } from "./sponsors";
import type { ProjectSummary } from "./types";

export type Status = "all" | "finalists" | "winners" | "both";
export type Sort = "newest" | "relevance" | "finalists" | "wins";

export interface Filters {
  q: string;
  year: number | "all";
  events: string[];
  sponsors: SponsorId[];
  tracks: string[]; // `${sponsorId}::${track}`
  status: Status;
  sort: Sort;
  hasCode: boolean;
  hasDemo: boolean;
  finalistMentions: boolean; // include finalists whose text mentions a selected sponsor
}

export const DEFAULT_FILTERS: Filters = {
  q: "",
  year: 2026,
  events: [],
  sponsors: [],
  tracks: [],
  status: "all",
  sort: "newest",
  hasCode: false,
  hasDemo: false,
  finalistMentions: false,
};

export const trackKey = (sponsorId: string, track: string | null) => `${sponsorId}::${track ?? ""}`;

export const sponsorWins = (p: ProjectSummary) => p.awards.filter((a) => a.kind === "sponsor");

/** Pure filter + sort. `fts` maps uuid -> bm25 rank (lower is better) for the current query. */
export function applyFilters(all: ProjectSummary[], f: Filters, fts: Map<string, number> | null): ProjectSummary[] {
  const q = f.q.trim().toLowerCase();
  const evSet = new Set(f.events);
  const spSet = new Set<string>(f.sponsors);
  const trSet = new Set(f.tracks);

  const out = all.filter((p) => {
    if (f.year !== "all" && p.year !== f.year) return false;
    if (evSet.size && !evSet.has(p.event)) return false;
    const wins = sponsorWins(p);
    if (f.status === "finalists" && !p.isFinalist) return false;
    if (f.status === "winners" && wins.length === 0) return false;
    if (f.status === "both" && !(p.isFinalist && wins.length > 0)) return false;
    if (spSet.size) {
      const wonSelected = wins.some((a) => spSet.has(a.sponsorId!));
      const finalistRelated = f.finalistMentions && p.isFinalist && p.mentions.some((m) => spSet.has(m));
      if (!wonSelected && !finalistRelated) return false;
    }
    if (trSet.size && !wins.some((a) => trSet.has(trackKey(a.sponsorId!, a.track)))) return false;
    if (f.hasCode && !p.repo) return false;
    if (f.hasDemo && !p.demo) return false;
    if (q) {
      const local = `${p.name} ${p.tagline ?? ""} ${p.techs.join(" ")} ${p.eventName}`.toLowerCase().includes(q);
      if (!local && !(fts && fts.has(p.uuid))) return false;
    }
    return true;
  });

  const newest = (a: ProjectSummary, b: ProjectSummary) => (b.eventStart ?? "").localeCompare(a.eventStart ?? "") || a.name.localeCompare(b.name);
  const winCount = (p: ProjectSummary) => sponsorWins(p).length;
  const rel = (p: ProjectSummary) => {
    const name = p.name.toLowerCase();
    const bonus = q && name === q ? -100 : q && name.includes(q) ? -50 : 0;
    return bonus + (fts?.get(p.uuid) ?? 0);
  };
  const cmp: Record<Sort, (a: ProjectSummary, b: ProjectSummary) => number> = {
    newest,
    finalists: (a, b) => Number(b.isFinalist) - Number(a.isFinalist) || winCount(b) - winCount(a) || newest(a, b),
    wins: (a, b) => winCount(b) - winCount(a) || Number(b.isFinalist) - Number(a.isFinalist) || newest(a, b),
    relevance: (a, b) => (q ? rel(a) - rel(b) : 0) || Number(b.isFinalist) - Number(a.isFinalist) || winCount(b) - winCount(a) || newest(a, b),
  };
  return out.sort(cmp[f.sort]);
}

// URL <-> filters
export function filtersFromParams(sp: URLSearchParams): Filters {
  const list = (k: string) => (sp.get(k) ? sp.get(k)!.split(",").filter(Boolean) : []);
  const y = sp.get("year");
  return {
    q: sp.get("q") ?? "",
    year: y === "all" ? "all" : y && /^\d{4}$/.test(y) ? Number(y) : DEFAULT_FILTERS.year,
    events: list("events"),
    sponsors: list("sponsors") as SponsorId[],
    tracks: sp.getAll("track"),
    status: (["all", "finalists", "winners", "both"].includes(sp.get("status") ?? "") ? sp.get("status") : "all") as Status,
    sort: (["newest", "relevance", "finalists", "wins"].includes(sp.get("sort") ?? "") ? sp.get("sort") : "newest") as Sort,
    hasCode: sp.get("code") === "1",
    hasDemo: sp.get("demo") === "1",
    finalistMentions: sp.get("fm") === "1",
  };
}

export function filtersToParams(f: Filters): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.year !== DEFAULT_FILTERS.year) sp.set("year", String(f.year));
  if (f.events.length) sp.set("events", f.events.join(","));
  if (f.sponsors.length) sp.set("sponsors", f.sponsors.join(","));
  f.tracks.forEach((t) => sp.append("track", t));
  if (f.status !== "all") sp.set("status", f.status);
  if (f.sort !== "newest") sp.set("sort", f.sort);
  if (f.hasCode) sp.set("code", "1");
  if (f.hasDemo) sp.set("demo", "1");
  if (f.finalistMentions) sp.set("fm", "1");
  return sp.toString();
}
