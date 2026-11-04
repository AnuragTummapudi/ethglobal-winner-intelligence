"""Incremental, resumable ETHGlobal ingest.

Usage:
  python3 -m ingest.cli discover                 # event archive + Mumbai 2026 current prizes
  python3 -m ingest.cli ingest --year 2026       # all finished 2026 events
  python3 -m ingest.cli ingest --year 2025
  python3 -m ingest.cli ingest --all             # every finished event with a showcase
  python3 -m ingest.cli ingest --events cannes2026,tokyo2026
  python3 -m ingest.cli reindex                  # rebuild derived tables + FTS from stored data

Options: --refresh (re-list finished events / re-fetch projects), --offline (cache only),
         --interval SECONDS (min delay between requests, default 1.2)

Pipeline per event:
  1. /events/<slug>/prizes  -> sponsor orgs + prize tables (allowlisted sponsors kept)
  2. /showcase?events=<slug>&page=N until empty -> listing_index (checkpointed per page)
  3. candidates = listing projects whose prize logos include ETHGlobal (finalist) or an
     allowlisted organization UUID
  4. /showcase/<slug>-<uuid> for each candidate -> official awards; include only if
     finalist or >=1 allowlisted sponsor award
"""
from __future__ import annotations

import argparse
import datetime as dt
import re
import sys
import time
import traceback
from pathlib import Path

from . import parse, tech
from .db import connect, j
from .http import Fetcher
from .sponsors import ALLOWED_ORG_UUIDS, FINALIST_ORG_UUID, MENTION_PATTERNS, SPONSORS, sponsor_for_org

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "data" / "explorer.db"
CACHE = ROOT / "data" / "cache"
CURRENT_EVENT = "mumbai"
LONG = 30 * 24 * 3600  # finished events don't change often; cache 30 days


def now() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def log(*a):
    print(*a, flush=True)


class Ingest:
    def __init__(self, args):
        self.args = args
        self.con = connect(DB_PATH)
        self.f = Fetcher(CACHE, min_interval=args.interval, offline=args.offline)
        self.errors = 0
        self.projects_fetched = 0
        for s in SPONSORS:
            self.con.execute(
                "INSERT INTO sponsors(id,name,org_uuid,aliases,website) VALUES(?,?,?,?,?) "
                "ON CONFLICT(id) DO UPDATE SET name=excluded.name, org_uuid=excluded.org_uuid, aliases=excluded.aliases, website=excluded.website",
                (s["id"], s["name"], s["org_uuid"], j(s["aliases"]), s["website"]),
            )
        self.con.commit()

    # ------------------------------------------------------------ helpers
    def source(self, r, kind, error=None):
        self.con.execute(
            "INSERT INTO sources(url,kind,http_status,fetched_at,sha256,cache_path,error) VALUES(?,?,?,?,?,?,?) "
            "ON CONFLICT(url) DO UPDATE SET http_status=excluded.http_status, fetched_at=excluded.fetched_at, sha256=excluded.sha256, cache_path=excluded.cache_path, error=excluded.error",
            (r.url, kind, r.status, dt.datetime.fromtimestamp(r.fetched_at, dt.timezone.utc).isoformat(timespec="seconds"), r.sha256, r.cache_path, error),
        )

    def fail(self, url, kind, err):
        self.errors += 1
        log(f"  ✗ {kind} {url}: {err}")
        self.con.execute(
            "INSERT INTO failures(url,kind,error,at) VALUES(?,?,?,?) ON CONFLICT(url) DO UPDATE SET error=excluded.error, at=excluded.at, attempts=attempts+1",
            (url, kind, str(err)[:500], now()),
        )
        self.con.commit()

    def clear_failure(self, url):
        self.con.execute("DELETE FROM failures WHERE url=?", (url,))

    def upsert_org(self, uuid, name, website=None, twitter=None):
        if not uuid:
            return
        row = self.con.execute("SELECT names_seen FROM orgs WHERE uuid=?", (uuid,)).fetchone()
        names = set()
        if row and row["names_seen"]:
            names = set(__import__("json").loads(row["names_seen"]))
        if name:
            names.add(name)
        self.con.execute(
            "INSERT INTO orgs(uuid,name,website,twitter,sponsor_id,names_seen) VALUES(?,?,?,?,?,?) "
            "ON CONFLICT(uuid) DO UPDATE SET name=COALESCE(excluded.name,name), website=COALESCE(excluded.website,website), "
            "twitter=COALESCE(excluded.twitter,twitter), sponsor_id=excluded.sponsor_id, names_seen=excluded.names_seen",
            (uuid, name, website, twitter, sponsor_for_org(uuid), j(sorted(names))),
        )

    # ------------------------------------------------------------ discovery
    def discover(self):
        log("→ discovering events from official showcase archive")
        r = self.f.get("/showcase", max_age=3600)
        self.source(r, "showcase-index")
        data = parse.parse_listing(r.text)
        for e in data["events"]:
            year = int(e["start_time"][:4]) if e.get("start_time") else None
            self.con.execute(
                "INSERT INTO events(slug,eg_id,name,year,type,medium,status,start_time,end_time,city,country,showcase_url,discovered_at) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET eg_id=excluded.eg_id, name=excluded.name, year=excluded.year, "
                "type=excluded.type, medium=excluded.medium, status=excluded.status, start_time=excluded.start_time, end_time=excluded.end_time, "
                "city=excluded.city, country=excluded.country, showcase_url=excluded.showcase_url",
                (e["slug"], e["id"], e["name"], year, e["type"], e["medium"], e["status"], e["start_time"], e["end_time"], e["city"], e["country"],
                 f"https://ethglobal.com/showcase?events={e['slug']}", now()),
            )
        self.con.commit()
        log(f"  {len(data['events'])} events in archive")
        self.event_prizes(CURRENT_EVENT, current=True)

    def event_prizes(self, slug, current=False):
        path = f"/events/{slug}/prizes"
        try:
            r = self.f.get(path, max_age=6 * 3600 if current else LONG)
        except Exception as e:
            self.fail("https://ethglobal.com" + path, "event-prizes", e)
            return
        self.source(r, "event-prizes")
        if r.status != 200:
            self.fail(r.url, "event-prizes", f"HTTP {r.status}")
            return
        try:
            blocks = parse.parse_event_prizes(r.text)
        except parse.ParseError as e:
            self.fail(r.url, "event-prizes", e)
            return
        if current:
            row = self.con.execute("SELECT 1 FROM events WHERE slug=?", (slug,)).fetchone()
            if not row:
                m = re.search(r'"slug":"' + slug + r'","type":"hackathon"[^{}]*?"startTime":"([^"]+)","endTime":"([^"]+)","status":"([a-z]+)"', parse.decode_flight(r.text))
                self.con.execute(
                    "INSERT INTO events(slug,name,year,type,status,start_time,end_time,showcase_url,discovered_at) VALUES(?,?,?,?,?,?,?,?,?)",
                    (slug, "ETHGlobal Mumbai 2026", 2026, "hackathon", m.group(3) if m else "upcoming", m.group(1) if m else None, m.group(2) if m else None,
                     f"https://ethglobal.com/events/{slug}", now()),
                )
        self.con.execute("DELETE FROM event_prizes WHERE event_slug=?", (slug,))
        kept = 0
        for b in blocks:
            self.upsert_org(b["org_uuid"], b["org_name"], b["org_website"], b["org_twitter"])
            sid = sponsor_for_org(b["org_uuid"])
            if not sid:
                continue  # never store other sponsors' prize tables
            for p in b["prizes"]:
                kept += 1
                self.con.execute(
                    "INSERT OR REPLACE INTO event_prizes(uuid,event_slug,sponsor_id,org_uuid,sponsor_name,name,emoji,type,category,amount,token,description,qualifications,items,links,sponsor_about,sponsor_total,source_url,fetched_at) "
                    "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (p["uuid"], slug, sid, b["org_uuid"], b["sponsor_name"], p["name"], p["emoji"], p["type"], p.get("category"), p["amount"], p["token"], p["description"],
                     p["qualifications"], j(p["items"]), j(p["links"]), b["about"], b["prize_amount"], r.url, now()),
                )
        self.con.execute("UPDATE events SET prizes_fetched=1 WHERE slug=?", (slug,))
        self.con.commit()
        log(f"  prizes {slug}: {len(blocks)} sponsors, {kept} allowlisted prize tracks stored")

    # ------------------------------------------------------------ listing
    def list_event(self, slug):
        ev = self.con.execute("SELECT * FROM events WHERE slug=?", (slug,)).fetchone()
        if ev["listing_complete"] and not self.args.refresh:
            log(f"  listing {slug}: complete ({ev['projects_listed']} projects) — skip")
            return
        page = 1 if self.args.refresh else max(1, ev["listing_pages"] + 1 if ev["listing_pages"] else 1)
        if page > 1:
            log(f"  listing {slug}: resuming at page {page}")
        seen_prev = None
        while True:
            path = f"/showcase?events={slug}&page={page}"
            data = None
            for attempt in range(2):
                try:
                    r = self.f.get(path, max_age=LONG)
                    self.source(r, "listing")
                    data = parse.parse_listing(r.text)
                    break
                except Exception as e:
                    self.f.invalidate(path)  # truncated/odd body: never keep it in cache
                    if attempt == 1:
                        self.fail("https://ethglobal.com" + path, "listing", e)
            if data is None:
                return  # checkpointed; the next run resumes from this page
            self.clear_failure("https://ethglobal.com" + path)
            projs = data["projects"]
            ids = tuple(p["uuid"] for p in projs)
            if not projs or ids == seen_prev:
                break
            seen_prev = ids
            for p in projs:
                cand = int(bool(set(p["prize_org_uuids"]) & (ALLOWED_ORG_UUIDS | {FINALIST_ORG_UUID})))
                self.con.execute(
                    "INSERT INTO listing_index(uuid,slug,event_slug,name,prize_org_uuids,candidate,listing_page,seen_at) VALUES(?,?,?,?,?,?,?,?) "
                    "ON CONFLICT(uuid) DO UPDATE SET slug=excluded.slug, event_slug=excluded.event_slug, name=excluded.name, "
                    "prize_org_uuids=excluded.prize_org_uuids, candidate=excluded.candidate, listing_page=excluded.listing_page, seen_at=excluded.seen_at",
                    (p["uuid"], p["slug"], slug, p["name"], j(p["prize_org_uuids"]), cand, page, now()),
                )
            self.con.execute("UPDATE events SET listing_pages=? WHERE slug=?", (page, slug))
            self.con.commit()
            if page % 5 == 0:
                log(f"    {slug} page {page} ({'cache' if r.from_cache else 'net'})")
            page += 1
        n = self.con.execute("SELECT COUNT(*), SUM(prize_org_uuids != '[]'), SUM(candidate) FROM listing_index WHERE event_slug=?", (slug,)).fetchone()
        self.con.execute(
            "UPDATE events SET listing_complete=1, projects_listed=?, projects_with_prizes=?, last_listed_at=? WHERE slug=?",
            (n[0], n[1] or 0, now(), slug),
        )
        self.con.commit()
        log(f"  listing {slug}: {n[0]} projects, {n[1] or 0} with any prize, {n[2] or 0} candidates")

    # ------------------------------------------------------------ project
    def amount_for(self, slug, org_uuid, prize_name, item_name):
        rows = self.con.execute("SELECT name, items FROM event_prizes WHERE event_slug=? AND org_uuid=?", (slug, org_uuid)).fetchall()
        import json as _j
        for row in rows:
            if (row["name"] or "").strip().lower() == (prize_name or "").strip().lower():
                for it in _j.loads(row["items"] or "[]"):
                    if (it.get("name") or "").strip().lower() == (item_name or "").strip().lower() and it.get("amount"):
                        return float(it["amount"])
        return None

    def fetch_project(self, uuid, slug, event_slug):
        url = f"https://ethglobal.com/showcase/{slug}-{uuid}"
        try:
            r = self.f.get(url, max_age=LONG)
        except Exception as e:
            self.fail(url, "project", e)
            return
        self.source(r, "project")
        if r.status != 200:
            self.fail(url, "project", f"HTTP {r.status}")
            return
        try:
            p = parse.parse_project(r.text, url)
            if p.get("source") != "flight" and not r.from_cache:
                raise parse.ParseError("flight payload missing")
        except Exception:
            self.f.invalidate(url)  # retry once with a fresh fetch
            try:
                r = self.f.get(url, max_age=0)
                p = parse.parse_project(r.text, url)
            except Exception as e:
                self.fail(url, "project", f"parse: {e}\n{traceback.format_exc()[-400:]}")
                return
        if not p.get("name"):
            self.f.invalidate(url)
            self.fail(url, "project", "no project name parsed")
            return
        if p.get("uuid") and p["uuid"] != uuid:
            p["errors"].append(f"uuid mismatch listing={uuid} page={p['uuid']}")
        if p.get("event_slug") and p["event_slug"] != event_slug:
            p["errors"].append(f"event mismatch listing={event_slug} page={p['event_slug']}")

        awards = []
        for a in p.get("awards", []):
            self.upsert_org(a["org_uuid"], a["org_name"])
            sid = sponsor_for_org(a["org_uuid"])
            is_final = a["prize_type"] == "finalist" and a["org_uuid"] == FINALIST_ORG_UUID
            kind = "finalist" if is_final else ("sponsor" if sid else "other")
            placement, rank = parse.placement_from_item(a["item_name"], a["prize_name"], a["prize_type"])
            if is_final:
                placement, rank = None, None
            if a["pool_prize"] and not placement:
                placement = "Pool prize"
            evidence = f"{a['sponsor_name']} - {a['prize_name'] if a['prize_type'] != 'finalist' else a['item_name']}"
            if placement and not is_final and a["item_name"] != a["prize_name"]:
                evidence += f" {a['item_name']}"
            awards.append({
                **a, "kind": kind, "sponsor_id": sid if kind == "sponsor" else None, "placement": placement, "rank": rank,
                "amount": self.amount_for(event_slug, a["org_uuid"], a["prize_name"], a["item_name"]) if kind == "sponsor" else None,
                "evidence": evidence,
            })

        # Cross-check flight awards against rendered "Winner of" lines
        html_orgs = sorted(w["org_uuid"] for w in p.get("winner_text_lines", []))
        flight_orgs = sorted(a["org_uuid"] for a in awards if a["org_uuid"])
        verification = "official-record"
        if p.get("source") == "flight" and html_orgs != flight_orgs:
            p["errors"].append(f"winner block mismatch html={html_orgs} flight={flight_orgs}")
            verification = "needs-review"
        if p.get("source") != "flight":
            verification = "html-fallback"

        is_finalist = int(any(a["kind"] == "finalist" for a in awards))
        eligible = sum(1 for a in awards if a["kind"] == "sponsor")
        included = int(is_finalist or eligible > 0)
        video = p.get("video_mux") or (f"https://www.youtube.com/watch?v={p['youtube_id']}" if p.get("youtube_id") else None)
        self.con.execute(
            "INSERT INTO projects(uuid,slug,showcase_url,event_slug,name,tagline,description,how_its_made,source_code_url,demo_url,video_url,youtube_id,auto_summary,"
            "is_finalist,eligible_award_count,included,parse_source,parse_errors,fetched_at,source_sha256,verification) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) "
            "ON CONFLICT(uuid) DO UPDATE SET slug=excluded.slug, showcase_url=excluded.showcase_url, event_slug=excluded.event_slug, name=excluded.name, tagline=excluded.tagline, "
            "description=excluded.description, how_its_made=excluded.how_its_made, source_code_url=excluded.source_code_url, demo_url=excluded.demo_url, video_url=excluded.video_url, "
            "youtube_id=excluded.youtube_id, auto_summary=excluded.auto_summary, is_finalist=excluded.is_finalist, eligible_award_count=excluded.eligible_award_count, "
            "included=excluded.included, parse_source=excluded.parse_source, parse_errors=excluded.parse_errors, fetched_at=excluded.fetched_at, source_sha256=excluded.source_sha256, verification=excluded.verification",
            (uuid, slug, url, event_slug, p["name"], p.get("tagline"), p.get("description"), p.get("how_its_made"), p.get("source_code_url"), p.get("demo_url"), video,
             p.get("youtube_id"), p.get("auto_summary"), is_finalist, eligible, included, p.get("source"), j(p["errors"]) if p["errors"] else None,
             dt.datetime.fromtimestamp(r.fetched_at, dt.timezone.utc).isoformat(timespec="seconds"), r.sha256, verification),
        )
        self.con.execute("DELETE FROM awards WHERE project_uuid=?", (uuid,))
        for a in awards:
            self.con.execute(
                "INSERT OR IGNORE INTO awards(project_uuid,event_slug,award_uuid,kind,sponsor_id,org_uuid,sponsor_name_raw,prize_name,prize_type,item_name,placement,placement_rank,listed_amount,pool_prize,evidence_url,evidence_text,verified) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (uuid, event_slug, a["award_uuid"], a["kind"], a["sponsor_id"], a["org_uuid"], a["sponsor_name"], a["prize_name"], a["prize_type"], a["item_name"],
                 a["placement"], a["rank"], a["amount"], int(a["pool_prize"]), url, a["evidence"], 1 if verification != "needs-review" else 0),
            )
        self.clear_failure(url)
        self.con.commit()
        self.projects_fetched += 1

    def fetch_candidates(self, slug):
        q = "SELECT l.uuid, l.slug FROM listing_index l LEFT JOIN projects p ON p.uuid=l.uuid WHERE l.event_slug=? AND l.candidate=1"
        if not self.args.refresh:
            q += " AND p.uuid IS NULL"
        rows = self.con.execute(q, (slug,)).fetchall()
        log(f"  details {slug}: {len(rows)} candidate project pages to fetch")
        for i, row in enumerate(rows, 1):
            self.fetch_project(row["uuid"], row["slug"], slug)
            if i % 25 == 0:
                log(f"    {slug} {i}/{len(rows)}")

    # ------------------------------------------------------------ derived
    def reindex(self):
        log("→ rebuilding derived tables + FTS")
        import json as _j
        self.con.execute("DELETE FROM project_technologies")
        self.con.execute("DELETE FROM project_mentions")
        self.con.execute("DELETE FROM projects_fts")
        mention_rx = {k: re.compile(v) for k, v in MENTION_PATTERNS.items()}
        for p in self.con.execute("SELECT uuid,name,tagline,description,how_its_made FROM projects WHERE included=1").fetchall():
            techs = tech.detect(p["tagline"], p["description"], p["how_its_made"])
            for t in techs:
                self.con.execute("INSERT OR IGNORE INTO project_technologies(project_uuid,tech) VALUES(?,?)", (p["uuid"], t))
            blob = "\n".join(x for x in (p["name"], p["tagline"], p["description"], p["how_its_made"]) if x)
            for sid, rx in mention_rx.items():
                if rx.search(blob):
                    self.con.execute("INSERT OR IGNORE INTO project_mentions(project_uuid,sponsor_id) VALUES(?,?)", (p["uuid"], sid))
            self.con.execute(
                "INSERT INTO projects_fts(uuid,name,tagline,description,how_its_made,tech) VALUES(?,?,?,?,?,?)",
                (p["uuid"], p["name"], p["tagline"] or "", p["description"] or "", p["how_its_made"] or "", " ".join(techs)),
            )
        self.con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_sync', ?)", (now(),))
        self.con.commit()
        n = self.con.execute("SELECT COUNT(*) FROM projects WHERE included=1").fetchone()[0]
        log(f"  indexed {n} included projects")

    # ------------------------------------------------------------ run
    def target_events(self):
        a = self.args
        q = "SELECT slug FROM events WHERE status='finished' AND type='hackathon'"
        params: list = []
        if a.events:
            slugs = [s.strip() for s in a.events.split(",") if s.strip()]
            q += f" AND slug IN ({','.join('?' * len(slugs))})"
            params += slugs
        elif a.year:
            q += " AND year=?"
            params.append(a.year)
        elif not a.all:
            raise SystemExit("choose --year, --events or --all")
        q += " AND slug != ? ORDER BY start_time DESC"
        params.append(CURRENT_EVENT)
        return [r[0] for r in self.con.execute(q, params).fetchall()]

    def run(self):
        run_id = self.con.execute("INSERT INTO scrape_runs(started_at,args,status) VALUES(?,?,?)", (now(), " ".join(sys.argv[1:]), "running")).lastrowid
        self.con.commit()
        status = "ok"
        try:
            self.discover()
            events = self.target_events()
            log(f"→ target events ({len(events)}): {', '.join(events)}")
            for slug in events:
                log(f"\n== {slug}")
                self.event_prizes(slug)
                self.list_event(slug)
                self.fetch_candidates(slug)
            self.reindex()
        except KeyboardInterrupt:
            status = "interrupted"
            log("interrupted — progress is checkpointed; re-run the same command to resume")
        except Exception:
            status = "error"
            traceback.print_exc()
        finally:
            self.con.execute(
                "UPDATE scrape_runs SET finished_at=?, status=?, network_requests=?, cache_hits=?, projects_fetched=?, errors=? WHERE id=?",
                (now(), status, self.f.network_requests, self.f.cache_hits, self.projects_fetched, self.errors, run_id),
            )
            self.con.commit()
            # Leave the file in rollback-journal mode so readers (the Next.js app) never depend on
            # -wal/-shm files that SQLite deletes when the last writer closes. No-op if another
            # ingest process still holds the database.
            try:
                self.con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
                self.con.execute("PRAGMA journal_mode=DELETE")
            except Exception:
                pass
            log(f"\nrun {status}: {self.f.network_requests} network requests, {self.f.cache_hits} cache hits, {self.projects_fetched} project pages parsed, {self.errors} errors")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="ingest")
    ap.add_argument("command", choices=["discover", "ingest", "reindex"])
    ap.add_argument("--year", type=int)
    ap.add_argument("--events")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--interval", type=float, default=2.0)
    args = ap.parse_args(argv)
    ing = Ingest(args)
    if args.command == "discover":
        ing.discover()
    elif args.command == "reindex":
        ing.reindex()
    else:
        ing.run()
    try:
        ing.con.execute("PRAGMA journal_mode=DELETE")
    except Exception:
        pass
    ing.con.close()


if __name__ == "__main__":
    main()
