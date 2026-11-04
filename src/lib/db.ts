import "server-only";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { isAllowedSponsor, type SponsorId } from "./sponsors";
import type { EventInfo, Meta, ProjectDetail, ProjectSummary, PublicAward } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "explorer.db");

let _db: DatabaseSync | null = null;
let _sig = "";

function fileSig(p: string) {
  try {
    const st = fs.statSync(p);
    return `${st.mtimeMs}:${st.size}:${st.ino}`;
  } catch {
    return "-";
  }
}

/**
 * Read-only connection. Reopened whenever the DB or its WAL changes on disk, so a
 * long-running dev server never reads through a stale WAL index after the ingest
 * pipeline writes, checkpoints, or removes its -wal/-shm files.
 */
export function db(): DatabaseSync | null {
  if (!fs.existsSync(DB_PATH)) return null;
  const sig = `${fileSig(DB_PATH)}|${fileSig(DB_PATH + "-wal")}`;
  if (!_db || sig !== _sig) {
    try {
      _db?.close();
    } catch {}
    _db = new DatabaseSync(DB_PATH, { readOnly: true });
    _sig = sig;
  }
  return _db;
}

type Row = Record<string, unknown>;
const s = (v: unknown) => (v == null ? null : String(v));

function toAward(r: Row): PublicAward | null {
  const kind = r.kind === "finalist" ? "finalist" : r.kind === "sponsor" ? "sponsor" : null;
  if (!kind) return null;
  const sid = s(r.sponsor_id);
  if (kind === "sponsor" && !isAllowedSponsor(sid)) return null; // hard guard: never leak other sponsors
  return {
    kind,
    sponsorId: kind === "sponsor" ? (sid as SponsorId) : null,
    track: (kind === "finalist" ? s(r.item_name)?.replace(/^[^\p{L}\p{N}]+/u, "") : s(r.prize_name))?.trim() || null,
    placement: s(r.placement),
    rank: r.placement_rank == null ? null : Number(r.placement_rank),
    amount: r.listed_amount == null ? null : Number(r.listed_amount),
    pool: !!r.pool_prize,
    evidence: s(r.evidence_text) ?? "",
  };
}

function groupBy<T>(rows: Row[], key: string, map: (r: Row) => T | null): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) {
    const v = map(r);
    if (v == null) continue;
    const k = String(r[key]);
    (m.get(k) ?? m.set(k, []).get(k)!).push(v);
  }
  return m;
}

const SUMMARY_SQL = `
  SELECT p.uuid, p.slug, p.name, p.tagline, p.event_slug, e.name AS event_name, e.year, e.start_time,
         p.is_finalist, p.source_code_url, p.demo_url, p.video_url, p.showcase_url, p.verification
  FROM projects p JOIN events e ON e.slug = p.event_slug
  WHERE p.included = 1 AND e.status = 'finished'`;

function summaries(where = "", params: (string | number)[] = []): ProjectSummary[] {
  const d = db();
  if (!d) return [];
  const rows = d.prepare(SUMMARY_SQL + where + " ORDER BY e.start_time DESC, p.is_finalist DESC, p.name").all(...params) as Row[];
  const awards = groupBy(
    d.prepare("SELECT * FROM public_awards ORDER BY kind = 'finalist' DESC, placement_rank IS NULL, placement_rank").all() as Row[],
    "project_uuid",
    toAward,
  );
  const techs = groupBy(d.prepare("SELECT project_uuid, tech FROM project_technologies").all() as Row[], "project_uuid", (r) => String(r.tech));
  const mentions = groupBy(d.prepare("SELECT project_uuid, sponsor_id FROM project_mentions").all() as Row[], "project_uuid", (r) =>
    isAllowedSponsor(s(r.sponsor_id)) ? (r.sponsor_id as SponsorId) : null,
  );
  return rows.map((r) => {
    const uuid = String(r.uuid);
    return {
      uuid,
      slug: String(r.slug),
      name: String(r.name),
      tagline: s(r.tagline),
      event: String(r.event_slug),
      eventName: String(r.event_name),
      year: Number(r.year),
      eventStart: s(r.start_time),
      isFinalist: !!r.is_finalist,
      awards: awards.get(uuid) ?? [],
      techs: techs.get(uuid) ?? [],
      mentions: mentions.get(uuid) ?? [],
      repo: s(r.source_code_url),
      demo: s(r.demo_url),
      hasVideo: !!r.video_url,
      url: String(r.showcase_url),
      verification: String(r.verification),
    };
  });
}

export function getProjects(): ProjectSummary[] {
  return summaries();
}

export function getProject(uuid: string): ProjectDetail | null {
  const d = db();
  if (!d) return null;
  const base = summaries(" AND p.uuid = ?", [uuid])[0];
  if (!base) return null;
  const r = d.prepare("SELECT description, how_its_made, auto_summary, video_url, youtube_id, fetched_at, parse_source, parse_errors FROM projects WHERE uuid=?").get(uuid) as Row;
  let errs: string[] = [];
  try {
    errs = r.parse_errors ? JSON.parse(String(r.parse_errors)) : [];
  } catch {}
  return {
    ...base,
    description: s(r.description),
    howItsMade: s(r.how_its_made),
    autoSummary: s(r.auto_summary),
    video: s(r.video_url),
    youtubeId: s(r.youtube_id),
    fetchedAt: s(r.fetched_at),
    parseSource: s(r.parse_source),
    parseErrors: errs,
  };
}

/** Full-text search over name, tagline, description, how-it's-made and detected tech. */
export function searchProjects(q: string): { uuid: string; rank: number }[] {
  const d = db();
  if (!d) return [];
  const terms = q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)
    .map((t) => `"${t.replace(/"/g, "")}"*`);
  if (!terms.length) return [];
  try {
    return (
      d
        .prepare(
          `SELECT uuid, bm25(projects_fts, 10.0, 6.0, 1.0, 1.0, 3.0) AS rank FROM projects_fts WHERE projects_fts MATCH ? ORDER BY rank LIMIT 2000`,
        )
        .all(terms.join(" AND ")) as Row[]
    ).map((r) => ({ uuid: String(r.uuid), rank: Number(r.rank) }));
  } catch {
    return [];
  }
}

export function getEvents(): EventInfo[] {
  const d = db();
  if (!d) return [];
  return (
    d
      .prepare(
        `SELECT e.slug, e.name, e.year, e.start_time, e.status, e.projects_listed, e.listing_complete,
          (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.included=1) AS included,
          (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.is_finalist=1) AS finalists
         FROM events e WHERE e.type='hackathon' ORDER BY e.start_time DESC`,
      )
      .all() as Row[]
  ).map((r) => ({
    slug: String(r.slug),
    name: String(r.name),
    year: Number(r.year),
    startTime: s(r.start_time),
    status: String(r.status),
    projectsListed: Number(r.projects_listed ?? 0),
    included: Number(r.included ?? 0),
    finalists: Number(r.finalists ?? 0),
    listingComplete: !!r.listing_complete,
  }));
}

export function getMeta(): Meta {
  const d = db();
  if (!d) return { lastSync: null, total: 0, finalists: 0, bountyWinners: 0, both: 0, years: [] };
  const m = d.prepare("SELECT value FROM meta WHERE key='last_sync'").get() as Row | undefined;
  const c = d
    .prepare(
      `SELECT COUNT(*) n, SUM(is_finalist) f, SUM(eligible_award_count>0) b, SUM(is_finalist AND eligible_award_count>0) both
       FROM projects p JOIN events e ON e.slug=p.event_slug WHERE p.included=1 AND e.status='finished'`,
    )
    .get() as Row;
  const years = (d.prepare("SELECT DISTINCT e.year FROM projects p JOIN events e ON e.slug=p.event_slug WHERE p.included=1 ORDER BY e.year DESC").all() as Row[]).map((r) =>
    Number(r.year),
  );
  return { lastSync: s(m?.value), total: Number(c.n ?? 0), finalists: Number(c.f ?? 0), bountyWinners: Number(c.b ?? 0), both: Number(c.both ?? 0), years };
}

// ------------------------------------------------------------------ coverage

export function getCoverage() {
  const d = db();
  if (!d) return null;
  const events = d
    .prepare(
      `SELECT e.slug, e.name, e.year, e.status, e.start_time, e.listing_complete, e.listing_pages, e.projects_listed, e.projects_with_prizes, e.prizes_fetched, e.last_listed_at,
        (SELECT COUNT(*) FROM listing_index l WHERE l.event_slug=e.slug AND l.candidate=1) candidates,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug) fetched,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.included=1) included,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.is_finalist=1) finalists,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.eligible_award_count>0) winners,
        (SELECT COUNT(*) FROM public_awards a WHERE a.event_slug=e.slug AND a.kind='sponsor') sponsor_awards,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.included=1 AND (p.source_code_url IS NULL OR p.source_code_url='')) no_code,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.included=1 AND (p.demo_url IS NULL OR p.demo_url='')) no_demo,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.included=1 AND p.video_url IS NULL) no_video,
        (SELECT COUNT(*) FROM projects p WHERE p.event_slug=e.slug AND p.verification!='official-record') needs_review
       FROM events e WHERE e.type='hackathon' ORDER BY e.start_time DESC`,
    )
    .all() as Row[];
  const failures = d.prepare("SELECT url, kind, error, at, attempts FROM failures ORDER BY at DESC").all() as Row[];
  const runs = d.prepare("SELECT * FROM scrape_runs ORDER BY id DESC LIMIT 12").all() as Row[];
  const bySponsor = d
    .prepare(
      `SELECT a.sponsor_id, e.year, COUNT(*) n, COUNT(DISTINCT a.project_uuid) projects FROM public_awards a JOIN events e ON e.slug=a.event_slug
       WHERE a.kind='sponsor' GROUP BY a.sponsor_id, e.year`,
    )
    .all() as Row[];
  const sources = d.prepare("SELECT kind, COUNT(*) n, MAX(fetched_at) last FROM sources GROUP BY kind").all() as Row[];
  return { events, failures, runs, bySponsor, sources };
}

// ------------------------------------------------------------------ sponsor intelligence

export interface CurrentTrack {
  uuid: string;
  sponsorId: SponsorId;
  name: string;
  emoji: string | null;
  type: string | null;
  continuity: boolean; // official category "continuity-track", or "Continuity" in the track name
  amount: number | null;
  description: string | null;
  qualifications: string | null;
  items: { name: string; rank: number | null; amount: number | null; quantity: number | null }[];
  links: { name: string; url: string }[];
  sponsorAbout: string | null;
  sponsorTotal: number | null;
  sourceUrl: string;
}

export function getCurrentTracks(): CurrentTrack[] {
  const d = db();
  if (!d) return [];
  return (d.prepare("SELECT * FROM event_prizes WHERE event_slug='mumbai' ORDER BY rowid").all() as Row[])
    .filter((r) => isAllowedSponsor(s(r.sponsor_id)))
    .map((r) => ({
      uuid: String(r.uuid),
      sponsorId: r.sponsor_id as SponsorId,
      name: String(r.name),
      emoji: s(r.emoji),
      type: s(r.type),
      continuity: r.category === "continuity-track" || /continuity/i.test(String(r.name)),
      amount: r.amount == null ? null : Number(r.amount),
      description: s(r.description),
      qualifications: s(r.qualifications),
      items: JSON.parse(String(r.items ?? "[]")),
      links: JSON.parse(String(r.links ?? "[]")),
      sponsorAbout: s(r.sponsor_about),
      sponsorTotal: r.sponsor_total == null ? null : Number(r.sponsor_total),
      sourceUrl: String(r.source_url),
    }));
}

export function getMumbaiEvent() {
  const d = db();
  if (!d) return null;
  return d.prepare("SELECT slug, name, status, start_time, end_time FROM events WHERE slug='mumbai'").get() as Row | undefined;
}
