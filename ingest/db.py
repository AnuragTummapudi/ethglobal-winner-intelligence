"""SQLite schema and idempotent upserts."""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

SCHEMA = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS events (
  slug TEXT PRIMARY KEY,
  eg_id INTEGER,
  name TEXT NOT NULL,
  year INTEGER,
  type TEXT, medium TEXT, status TEXT,
  start_time TEXT, end_time TEXT, city TEXT, country TEXT,
  showcase_url TEXT,
  discovered_at TEXT,
  listing_complete INTEGER DEFAULT 0,
  listing_pages INTEGER DEFAULT 0,
  projects_listed INTEGER DEFAULT 0,
  projects_with_prizes INTEGER DEFAULT 0,
  prizes_fetched INTEGER DEFAULT 0,
  last_listed_at TEXT
);

CREATE TABLE IF NOT EXISTS sponsors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  org_uuid TEXT NOT NULL,
  aliases TEXT,
  website TEXT
);

-- Every organization seen anywhere (audit only; never displayed as a sponsor unless allowlisted)
CREATE TABLE IF NOT EXISTS orgs (
  uuid TEXT PRIMARY KEY,
  name TEXT, website TEXT, twitter TEXT,
  sponsor_id TEXT REFERENCES sponsors(id),
  names_seen TEXT
);

-- Lightweight index of every project seen on listing pages (for coverage stats + resumability)
CREATE TABLE IF NOT EXISTS listing_index (
  uuid TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  event_slug TEXT NOT NULL,
  name TEXT,
  prize_org_uuids TEXT,
  candidate INTEGER NOT NULL DEFAULT 0,  -- has a finalist/allowlisted prize logo on the listing
  listing_page INTEGER,
  seen_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_listing_event ON listing_index(event_slug);

CREATE TABLE IF NOT EXISTS projects (
  uuid TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  showcase_url TEXT NOT NULL UNIQUE,
  event_slug TEXT NOT NULL REFERENCES events(slug),
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,
  how_its_made TEXT,
  source_code_url TEXT,
  demo_url TEXT,
  video_url TEXT,
  youtube_id TEXT,
  auto_summary TEXT,
  is_finalist INTEGER NOT NULL DEFAULT 0,
  eligible_award_count INTEGER NOT NULL DEFAULT 0,
  included INTEGER NOT NULL DEFAULT 0,
  parse_source TEXT,
  parse_errors TEXT,
  fetched_at TEXT,
  source_sha256 TEXT,
  verification TEXT NOT NULL DEFAULT 'unverified'  -- 'official-record' when awards parsed from the official page
);
CREATE INDEX IF NOT EXISTS idx_projects_event ON projects(event_slug);

-- Raw awards exactly as published on the project page, including non-allowlisted sponsors (audit only).
CREATE TABLE IF NOT EXISTS awards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_uuid TEXT NOT NULL REFERENCES projects(uuid) ON DELETE CASCADE,
  event_slug TEXT NOT NULL,
  award_uuid TEXT,
  kind TEXT NOT NULL,              -- 'finalist' | 'sponsor' | 'other'
  sponsor_id TEXT REFERENCES sponsors(id),   -- set only for allowlisted orgs
  org_uuid TEXT,
  sponsor_name_raw TEXT,
  prize_name TEXT,                 -- original track name
  prize_type TEXT,
  item_name TEXT,
  placement TEXT,
  placement_rank INTEGER,
  listed_amount REAL,              -- only when the official prize item states it
  pool_prize INTEGER DEFAULT 0,
  evidence_url TEXT NOT NULL,
  evidence_text TEXT,
  verified INTEGER NOT NULL DEFAULT 1,
  UNIQUE(project_uuid, org_uuid, prize_name, item_name)
);
CREATE INDEX IF NOT EXISTS idx_awards_project ON awards(project_uuid);

-- Public view: finalist + allowlisted sponsor awards ONLY.
CREATE VIEW IF NOT EXISTS public_awards AS
  SELECT * FROM awards WHERE kind = 'finalist' OR (kind = 'sponsor' AND sponsor_id IS NOT NULL);

CREATE TABLE IF NOT EXISTS event_prizes (
  uuid TEXT PRIMARY KEY,
  event_slug TEXT NOT NULL,
  sponsor_id TEXT REFERENCES sponsors(id),
  org_uuid TEXT,
  sponsor_name TEXT,
  name TEXT, emoji TEXT, type TEXT, category TEXT, amount REAL, token TEXT,
  description TEXT, qualifications TEXT,
  items TEXT, links TEXT,
  sponsor_about TEXT, sponsor_total REAL,
  source_url TEXT, fetched_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_event_prizes_event ON event_prizes(event_slug);

CREATE TABLE IF NOT EXISTS project_technologies (
  project_uuid TEXT NOT NULL REFERENCES projects(uuid) ON DELETE CASCADE,
  tech TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'text-detected',
  PRIMARY KEY (project_uuid, tech)
);

CREATE TABLE IF NOT EXISTS project_mentions (
  project_uuid TEXT NOT NULL REFERENCES projects(uuid) ON DELETE CASCADE,
  sponsor_id TEXT NOT NULL REFERENCES sponsors(id),
  PRIMARY KEY (project_uuid, sponsor_id)
);

CREATE TABLE IF NOT EXISTS sources (
  url TEXT PRIMARY KEY,
  kind TEXT, http_status INTEGER, fetched_at TEXT, sha256 TEXT, cache_path TEXT, error TEXT
);

CREATE TABLE IF NOT EXISTS failures (
  url TEXT PRIMARY KEY, kind TEXT, error TEXT, at TEXT, attempts INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS scrape_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT, finished_at TEXT, args TEXT, status TEXT,
  network_requests INTEGER, cache_hits INTEGER, projects_fetched INTEGER, errors INTEGER, notes TEXT
);

CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);

CREATE VIRTUAL TABLE IF NOT EXISTS projects_fts USING fts5(
  uuid UNINDEXED, name, tagline, description, how_its_made, tech,
  tokenize = 'porter unicode61'
);
"""


def connect(path: Path) -> sqlite3.Connection:
    path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(path, timeout=60)
    con.execute("PRAGMA busy_timeout=60000")
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    # migrations for databases created by earlier versions
    cols = {r[1] for r in con.execute("PRAGMA table_info(event_prizes)")}
    if "category" not in cols:
        con.execute("ALTER TABLE event_prizes ADD COLUMN category TEXT")
    return con


def j(x) -> str:
    return json.dumps(x, ensure_ascii=False)
