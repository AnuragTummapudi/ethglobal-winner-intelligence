# Claude Code — Build the ETHGlobal Winner Intelligence Explorer

You are a senior full-stack engineer, careful web-data researcher, and product designer. Build a working, local-first research tool **now**, not a slide deck or a mockup. This tool is for deciding what to build at ETHGlobal Mumbai 2026 by studying verified historical ETHGlobal finalists and winners of bounty tracks from exactly twelve current Mumbai sponsors.

## Critical sources
- Official showcase: https://ethglobal.com/showcase
- ETHGlobal events archive: https://ethglobal.com/events
- Current Mumbai prizes: https://ethglobal.com/events/mumbai/prizes
- Matt Wong's original explorer: https://www.ethglobalexplorer.com/
- Original open GitHub project to inspect for ideas/data pipelines (respect its actual license): https://github.com/MattWong-ca/ethglobal-explorer
- The original project's ETHGlobal case study: https://ethglobal.com/showcase/ethglobal-explorer-i8ie4
- Twelve track briefs are in `reference/sponsors/*.txt` (read ALL before implementing any sponsor-track analysis).

**Do not assume the old Explorer is complete.** Its public event selector was checked on 2026-11-04 and appeared to stop at 2025, while the OFFICIAL showcase already publishes 2026 events and projects. Official ETHGlobal pages are our award source of truth; the old Explorer is reference/inspiration and, only if its license and terms permit, a historical data bootstrap.

## Exactly twelve permitted sponsors
Canonical IDs, with verified historical aliases only:
1. `world` — World (historically Worldcoin, when supported by official award records)
2. `1inch` — 1inch
3. `0g` — 0G / 0G Labs
4. `uniswap-foundation` — Uniswap Foundation
5. `arc` — Arc
6. `hedera` — Hedera
7. `arkiv` — Arkiv
8. `whitechain` — Whitechain
9. `ethereum-foundation` — Ethereum Foundation
10. `ens` — ENS
11. `definitive` — Definitive / Definitive Finance
12. `chainlink` — Chainlink

Aliases must be evidence-based, not fuzzy substring matching. IMPORTANT: do NOT conflate Arc with generic Circle awards; Whitechain with Optimism; Ethereum Foundation with ETHGlobal; Uniswap Foundation with every Uniswap mention; or a sponsor integration with a bounty victory. Nothing from any thirteenth sponsor is an allowed bounty filter or badge.

## Exact inclusion logic
- Include **ALL verified ETHGlobal event finalists** (event-wide distinction) regardless of whether they won a sponsor bounty. Finalist is not a sponsor.
- Also include **ALL verified bounty-winning projects** where at least one awarded sponsor matches our twelve-name allowlist.
- A project may meet both criteria. Merge it into ONE result and show **Finalist + each eligible sponsor win**, with exact original track and placement, when verified.
- Projects that are neither verified finalists nor winners of one of our 12 sponsors MUST NOT enter the main results.
- Other sponsors' prize badges, sponsor filters, and awards must NEVER appear in this app, including on multi-award projects. Preserve raw awards privately for audit if helpful, but filter public results by the allowlist.
- Separate optional indicator **"integrated sponsor X"** from **"won sponsor X prize"**. The first must never count as a bounty win.
- The sponsor selection should work on eligible sponsor awards; finalist-only projects remain accessible in an **All Finalists** view. An optional "Sponsor-related finalists only" toggle can narrow finalists to an evidenced relevant sponsor.
- Do not fabricate finalist, winner, track, rank, amounts, demo links, GitHub links, or event year. Use `unknown` when missing.

## Coverage and data verification
- Discover actual ETHGlobal hackathons from the events archive instead of trusting a hardcoded 2026 roster.
- As of **2026-11-04**, include all completed 2026 events found: investigate HackMoney 2026, Cannes 2026, Open Agents, New York 2026, Lisbon 2026, ETHOnline 2026, Tokyo 2026, and any other qualifying completed events. Do not show Mumbai 2026 as a past winning event before its winners are published.
- Cover 2025 and older ETHGlobal events where reliable project/award data exists, going back as far as official records reliably support. Prioritize 2026 + 2025 for the first usable build, then backfill older years. Do not falsely claim complete historical coverage.
- Explore official showcase pagination (e.g. `?page=2`), event filters (e.g. `?events=cannes2026`), and per-project pages. Do not invent API endpoints. Inspect actual public HTML/network data and use the least brittle lawful discovery route available.
- On individual official showcase project pages, extract "Created At", EVERY line in "Winner of", the original exact partner/track/rank, "Project Description", "How it's Made", source-code URL(s), live-demo URL(s), video when present, and other available public fields.
- A validated **finalist** requires an official ETHGlobal finalist award/record, not a guess based on being popular or winning a partner prize.
- Sources and provenance per record: official page URL, extracted text/field, fetched timestamp, verification status, parsing errors if any.
- Handle old pages, redirects, pagination, duplicate project names, multiple awards, missing media, inconsistent aliases, changed DOM, and conflicting sources. Key projects by canonical showcase URL/slug + event, NOT title alone.
- Audit manually (or through test fixtures from actual pages) a representative 2026 sample. Ground-truth examples to verify:
  * https://ethglobal.com/showcase/dive-5hxbp — Cannes 2026, ETHGlobal finalist, World + Hedera + 0G bounty wins
  * https://ethglobal.com/showcase/enshell-6t95y — Cannes 2026, ETHGlobal finalist + Chainlink bounty
  * https://ethglobal.com/showcase/airlock-ph6bx — Tokyo 2026, World bounty
  * https://ethglobal.com/showcase/onda-q1we4 — Cannes 2026, Arc bounty with explicit placement
- Ingest only public data. Honor robots.txt/terms, use bounded concurrency, backoff, caching, conditional requests, and resume-on-failure. Do not bypass login walls, CAPTCHA, rate limits, or anti-bot controls. Do not mass-clone or reproduce source code without authorization. The linked open repo's license must be inspected before copying any implementation.

## Implementation: fastest robust working solution
- Inspect repository and available environment. If empty, create a Next.js App Router + TypeScript + Tailwind application with a clean database and ingestion scripts. Prefer local SQLite (FTS5 for fast keyword search) or another **zero-setup** durable local DB. No paid services, Supabase account, auth, or API key required for MVP.
- Write resilient incremental scraper/ETL scripts (Python requests + BeautifulSoup for static HTML; Playwright only for genuinely dynamic pages), raw response snapshots where legal, normalizers, validators, resumable checkpoints, idempotent upserts, event index, and CLI commands `ingest:2026`, `ingest:all`, `verify`, `dev` (or clear equivalents). Document exactly how to run.
- Schema includes projects, events, sponsors, awards, project_technologies, sources, scrape_runs. Award = sponsorId, eventId, originalTrackName, placement, amount when genuinely shown, evidenceUrl, verified. Finalist = separate official award status tied to event.
- First create usable, REAL 2026 records and surface them in the UI; incrementally fill 2025/older afterward. No fabricated seeded projects and no indefinitely spinning skeletons. If scraping is blocked, preserve a working app with the genuine already-verified fixtures above, label the limited coverage, and explain next lawful steps.

## Product UI: "ETHGlobal Winner Intelligence"
This is a **research workstation**, not a generic hackathon gallery. Use the efficiency of Matt Wong's explorer but design a substantially more polished, information-dense and trustworthy interface. Think Linear/Arc-quality product UX: refined typography, precise grid, strong contrast, generous but efficient spacing, restrained color, Phosphor icons, excellent mobile responsiveness, optional dark/light mode, polished skeleton/loading/empty/error states. No giant gradient hero, generic AI visuals, excessive card chrome, or unnecessary motion.

Main screen:
1. Compact header: title, total verified results, data coverage and last sync.
2. High-utility controls: full-text search; selectable 2026/2025/all years; event picker; sponsor multi-select **containing only the 12 allowed sponsors**; **All / Finalists / Bounty winners / Both** status tabs; exact sponsor-track filter; sort by newest, finalists first, most sponsor wins, and relevance; optional "has code"/"has demo".
3. Default state: **2026, verified finalist + allowlisted bounty winners**, newest events first. Make the year switch obvious.
4. Dense, beautiful table/grid toggle. Each row/card: project name, short description, event/year, finalist status, allowed sponsor-winner chips, exact track and placement, technology tags when verifiable, GitHub/demo buttons. No ineligible sponsor logo or label anywhere.
5. Click opens elegant side drawer / project detail: problem, solution, how it works, architecture/technologies when sourced, original winner records, sources/evidence, GitHub/demo/video links, 3–5 sentence neutral "Why this is interesting" summary clearly marked as analysis.
6. Saved inspiration shortlist using localStorage, compare 2–3 projects side-by-side, copy summary/citations, open original source quickly.
7. "Sponsor intelligence" page: 12 fixed sponsor cards with their **CURRENT MUMBAI 2026** prize tracks and qualification constraints parsed accurately from `reference/sponsors`. For each track, link verified relevant historical winners (never imply old winners won the newly defined track). Highlight recurring build patterns, technical primitives, and inspiration gaps with sources and confidence labels. Keep current track requirements strictly separate from historical awards.
8. A simple coverage page showing discovered events, number of crawled projects, verified finalists, eligible bounty winners, incomplete fields, and failed pages. Show when results may be incomplete.

## Quality gates and delivery
- Strictly test inclusion/exclusion: 12 allowlisted sponsor wins; finalist without selected sponsor; finalist + multiple allowed wins; ineligible sponsor-only winner excluded; allowed + ineligible multi-winner shows only allowed badges; no false finalist; no 2026 Mumbai past winners until event completed.
- Validate 2026 sample records against the OFFICIAL showcase, not the old Explorer. Test search, sponsor filters, year/event filters, data deduplication, pagination, missing links, mobile layout, keyboard accessibility.
- Build the actual app, run typecheck/lint/tests, launch locally if possible, inspect the running UI, fix problems; do not stop at writing an implementation plan.
- Finish with a concise report: files created, commands, number of **actually verified** entries by year and sponsor, events covered, 2026 examples checked, coverage limitations, and the exact local URL. Never exaggerate coverage.
- If time or site access is constrained, **finish a usable verified 2026 MVP first**; do not ask clarifying questions or get stuck designing an elaborate backend.

Go inspect sources, read all sponsor briefs, implement and validate.
