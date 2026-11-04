import "server-only";
import { db, getCurrentTracks, getProjects, type CurrentTrack } from "./db";
import { IDEAS, type Idea } from "./top15";
import { PROBLEMS, type Problem, type UseCase } from "./top15-usecases";
import { SPONSORS, type SponsorId } from "./sponsors";
import type { ProjectSummary } from "./types";

type Row = Record<string, unknown>;

export interface ResolvedTrack {
  uuid: string;
  sponsorId: SponsorId;
  name: string;
  emoji: string | null;
  total: number | null;
  top: number | null; // best single placement value listed on the official page
  winners: number; // number of paid placements
  role: string;
}

export interface ThemeStats {
  label: string;
  y2026: number;
  y2025: number;
  finalists: number;
  total: number;
}

export interface ResolvedIdea extends Omit<Idea, "stack" | "precedents" | "theme"> {
  rank: number;
  tracks: ResolvedTrack[];
  ceiling: number;
  sponsors: SponsorId[];
  precedents: { p: ProjectSummary; note: string }[];
  theme: ThemeStats;
  crowding: "Open" | "Light" | "Busy" | "Crowded";
  problem: Problem | null;
  useCases: UseCase[];
}

export interface Insights {
  projects: number;
  finalists: number;
  finalistsWithWin: number;
  avgWinsFinalist: number;
  avgWinsOther: number;
  howMadeFinalist: number;
  howMadeOther: number;
  demoFinalist: number;
  demoOther: number;
  repoFinalist: number;
  techLift: { tech: string; fin: number; other: number; lift: number }[];
  pairs: { a: SponsorId; b: SponsorId; n: number }[];
  triple: ProjectSummary[];
  noHistory: SponsorId[];
  pool: { sponsorId: SponsorId; scratch: number; total: number }[];
  scratchPool: number;
  themes: ThemeStats[];
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

const isContinuity = (t: CurrentTrack) => t.continuity;

export function loadTexts() {
  const d = db();
  const rows = d
    ? (d.prepare("SELECT p.uuid, p.is_finalist, p.how_its_made, p.demo_url, p.source_code_url, e.year, lower(coalesce(p.name,'')||' '||coalesce(p.tagline,'')||' '||coalesce(p.description,'')||' '||coalesce(p.how_its_made,'')) AS txt FROM projects p JOIN events e ON e.slug=p.event_slug WHERE p.included=1").all() as Row[])
    : [];
  return rows.map((r) => ({
    uuid: String(r.uuid),
    fin: !!r.is_finalist,
    year: Number(r.year),
    txt: String(r.txt),
    how: String(r.how_its_made ?? ""),
    demo: !!r.demo_url,
    repo: !!r.source_code_url,
  }));
}

export function themeStats(label: string, rx: string, texts: ReturnType<typeof loadTexts>): ThemeStats {
  const re = new RegExp(rx, "i");
  let y2026 = 0, y2025 = 0, finalists = 0;
  for (const t of texts) {
    if (!re.test(t.txt)) continue;
    if (t.year === 2026) y2026++;
    else if (t.year === 2025) y2025++;
    if (t.fin) finalists++;
  }
  return { label, y2026, y2025, finalists, total: y2026 + y2025 };
}

const EXTRA_THEMES: [string, string][] = [
  ["x402 pay-per-call", "\\bx402\\b"],
  ["agent identity / ERC-8004", "erc-?8004|agent identit|agent reputation"],
  ["Uniswap v4 / hooks", "v4 hook|uniswap v4"],
  ["escrow", "\\bescrow"],
  ["MCP servers", "\\bmcp\\b"],
  ["prediction markets", "prediction market"],
  ["RWA / tokenization", "\\brwa\\b|real[- ]world asset|tokeniz"],
  ["merchant checkout", "checkout|point of sale|\\bpos\\b|merchant"],
  ["subscriptions", "subscription|recurring payment"],
  ["copy / social trading", "copy[- ]trad|social trading|leaderboard"],
  ["robots / physical devices", "\\brobot|drone|hardware wallet|wearable|esp32|\\bnfc\\b"],
  ["invoices / receivables", "\\binvoice"],
  ["inheritance / recovery", "inheritance|social recovery|dead.?man|wallet recovery"],
  ["post-quantum", "post-quantum|quantum"],
  ["AI image / video / voice", "image generation|video generation|text-to-speech|voice agent"],
  ["India / UPI / remittance", "\\bupi\\b|\\bindia\\b|remittance|rupee|\\binr\\b"],
  ["private RPC reads", "anon-?rpc|private (?:rpc|reads)|metadata leak"],
];

export function getInsights(): Insights {
  const all = getProjects();
  const texts = loadTexts();
  const fin = all.filter((p) => p.isFinalist);
  const other = all.filter((p) => !p.isFinalist);
  const wins = (p: ProjectSummary) => p.awards.filter((a) => a.kind === "sponsor").length;
  const finT = texts.filter((t) => t.fin), othT = texts.filter((t) => !t.fin);

  const tf = new Map<string, number>(), to = new Map<string, number>();
  fin.forEach((p) => p.techs.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1)));
  other.forEach((p) => p.techs.forEach((t) => to.set(t, (to.get(t) ?? 0) + 1)));
  const techLift = [...tf.entries()]
    .filter(([, n]) => n >= 10)
    .map(([tech, n]) => {
      const f = n / fin.length, o = (to.get(tech) ?? 0) / Math.max(1, other.length);
      return { tech, fin: f, other: o, lift: f / Math.max(o, 0.005) };
    })
    .sort((a, b) => b.lift - a.lift)
    .slice(0, 6);

  const pairCount = new Map<string, number>();
  for (const p of all) {
    const s = [...new Set(p.awards.filter((a) => a.kind === "sponsor").map((a) => a.sponsorId!))].sort();
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) pairCount.set(`${s[i]}|${s[j]}`, (pairCount.get(`${s[i]}|${s[j]}`) ?? 0) + 1);
  }
  const pairs = [...pairCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => {
    const [a, b] = k.split("|") as [SponsorId, SponsorId];
    return { a, b, n };
  });
  const triple = all.filter((p) => new Set(p.awards.filter((a) => a.kind === "sponsor").map((a) => a.sponsorId)).size >= 3);

  const hist = new Set(all.flatMap((p) => p.awards.filter((a) => a.kind === "sponsor").map((a) => a.sponsorId!)));
  const tracks = getCurrentTracks();
  const pool = SPONSORS.map((s) => {
    const mine = tracks.filter((t) => t.sponsorId === s.id);
    return { sponsorId: s.id, scratch: mine.filter((t) => !isContinuity(t)).reduce((a, t) => a + (t.amount ?? 0), 0), total: mine.reduce((a, t) => a + (t.amount ?? 0), 0) };
  });

  return {
    projects: all.length,
    finalists: fin.length,
    finalistsWithWin: fin.filter((p) => wins(p) > 0).length,
    avgWinsFinalist: fin.reduce((a, p) => a + wins(p), 0) / Math.max(1, fin.length),
    avgWinsOther: other.reduce((a, p) => a + wins(p), 0) / Math.max(1, other.length),
    howMadeFinalist: median(finT.map((t) => t.how.length)),
    howMadeOther: median(othT.map((t) => t.how.length)),
    demoFinalist: finT.filter((t) => t.demo).length / Math.max(1, finT.length),
    demoOther: othT.filter((t) => t.demo).length / Math.max(1, othT.length),
    repoFinalist: finT.filter((t) => t.repo).length / Math.max(1, finT.length),
    techLift,
    pairs,
    triple,
    noHistory: SPONSORS.filter((s) => !hist.has(s.id)).map((s) => s.id),
    pool,
    scratchPool: pool.reduce((a, p) => a + p.scratch, 0),
    themes: EXTRA_THEMES.map(([l, rx]) => themeStats(l, rx, texts)).sort((a, b) => b.y2026 - a.y2026),
  };
}

export function getTop15(): ResolvedIdea[] {
  const tracks = new Map(getCurrentTracks().map((t) => [t.uuid, t]));
  const projects = new Map(getProjects().map((p) => [p.uuid, p]));
  const texts = loadTexts();
  return IDEAS.map((idea, i) => {
    const rt: ResolvedTrack[] = idea.stack
      .map(({ track, role }) => {
        const t = tracks.get(track);
        if (!t) return null;
        const amounts = t.items.map((x) => x.amount ?? 0);
        return {
          uuid: t.uuid,
          sponsorId: t.sponsorId,
          name: t.name,
          emoji: t.emoji,
          total: t.amount,
          top: amounts.length ? Math.max(...amounts) : t.amount,
          winners: t.items.reduce((a, x) => a + (x.quantity ?? 1), 0),
          role,
        } satisfies ResolvedTrack;
      })
      .filter(Boolean) as ResolvedTrack[];
    const theme = themeStats(idea.theme.label, idea.theme.rx, texts);
    const crowding = theme.total === 0 ? "Open" : theme.total <= 12 ? "Light" : theme.total <= 45 ? "Busy" : "Crowded";
    return {
      ...idea,
      rank: i + 1,
      tracks: rt,
      ceiling: rt.reduce((a, t) => a + (t.top ?? 0), 0),
      sponsors: [...new Set(rt.map((t) => t.sponsorId))],
      precedents: idea.precedents.map((x) => ({ p: projects.get(x.uuid)!, note: x.note })).filter((x) => x.p),
      theme,
      crowding,
      problem: PROBLEMS[idea.slug]?.problem ?? null,
      useCases: PROBLEMS[idea.slug]?.useCases ?? [],
    };
  });
}
