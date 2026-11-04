# ETHGlobal Winner Intelligence

A local-first research workstation for ETHGlobal Mumbai 2026. It shows **verified ETHGlobal finalists** and **verified bounty winners from exactly 12 Mumbai sponsors**: World, 1inch, 0G, Uniswap Foundation, Arc, Hedera, Arkiv, Whitechain, Ethereum Foundation, ENS, Definitive, Chainlink.

No accounts, API keys or paid services: Python stdlib crawler → SQLite (FTS5) → Next.js 16 app.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

The repo ships with `data/explorer.db` already populated. To refresh or extend it:

```bash
npm run ingest:2026    # all finished 2026 events (incremental, resumable)
npm run ingest:2025    # 2025 events back to ETHGlobal Taipei
npm run verify         # data quality gates (exit 1 on a hard failure)
npm test               # filter unit tests + verify
```

Other commands: `npm run discover` (event archive + current Mumbai prizes), `npm run reindex` (rebuild tech tags, mentions and FTS without network), `python3 -m ingest.cli ingest --events cannes2026,tokyo2026`, `--refresh` (re-fetch), `--offline` (cache only), `--interval 3` (slower crawl).

## Deploy on Vercel

Import the repo in Vercel with the defaults (framework: Next.js, build `next build`, no environment variables). The committed `data/explorer.db` is bundled into every server function via `outputFileTracingIncludes` in `next.config.ts` and opened read-only, so the deployment needs no database service. Node 22.13+ is required for `node:sqlite` (`engines` in `package.json`; Vercel's default Node 22.x/24.x both work).

To publish fresh data: run the ingest locally, then commit the updated `data/explorer.db` and push. The crawler cannot run on Vercel (read-only filesystem, and it is meant to be run politely by hand).

`artifact/` holds a static, serverless snapshot of the same data (`index.html` + `data.json`) used for the shareable Claude artifact. Refresh it with `curl http://localhost:3000/api/export -o artifact/data.json` while `npm run dev` is running.

## Pages

- **Explore** (`/`): full-text search (FTS5 over name, tagline, description, how-it's-made, detected tech), year (default 2026), events, sponsor multi-select limited to the 12, exact prize track, All / Finalists / Bounty winners / Both, has code / has demo, sorts (newest, relevance, finalists first, most sponsor prizes), table or cards, shareable URL state, project drawer with award ledger, team text, links, provenance and a labelled rule-based "why this is interesting" note.
- **Sponsor intelligence** (`/sponsors`): 12 sections. Left: current Mumbai 2026 tracks, prizes and qualification rules from the official prizes page. Right: verified past results, recurring tracks, notable winners, over-represented tech, co-winning sponsors, and hand-written pattern notes with a confidence label. Historical projects linked to a current track are theme matches, explicitly not winners of that track.
- **Shortlist** (`/shortlist`): bookmarks in localStorage, compare up to 3 side by side, copy citations.
- **Coverage** (`/coverage`): per-event crawl status, counts, missing fields, failures and ingest runs.

## How the data is built

1. **Discover**: the official showcase page embeds ETHGlobal's event archive (80 events). Mumbai's prize page provides current tracks and each sponsor's ETHGlobal **organization UUID**.
2. **Event prizes**: `/events/<slug>/prizes` gives each event's sponsor organizations and prize tables (tier values). Only allowlisted sponsors' tables are stored.
3. **Listing**: `/showcase?events=<slug>&page=N` until empty. Each card lists prize-sponsor organization UUIDs. A project becomes a *candidate* only if one is ETHGlobal (finalists) or an allowlisted sponsor.
4. **Project pages**: each candidate's official page is parsed from its server-rendered props (prize type `finalist`, sponsor organization, track, tier) and cross-checked against the rendered "Winner of" block. It is **included** only if it has an official finalist award or at least one allowlisted sponsor prize.

Sponsor matching is by organization UUID, never by name (`ingest/sponsors.py`). Arc (`tc25z`) is separate from Circle, Whitechain from Optimism, Ethereum Foundation from ETHGlobal, and Uniswap Foundation prizes are only those under its organization. Text mentions of sponsor tech appear as "mention only" and never count as wins. Other sponsors' awards are stored for audit in `awards` with `kind='other'` and are excluded by the `public_awards` view and a second guard in `src/lib/db.ts`.

Placement is shown only when ETHGlobal publishes it ("1st place"); track-style prizes show "Winner". "Listed" amounts are the tier values on that event's official prize table, not confirmed payouts.

Crawling etiquette: public pages only, no login or cookies, single connection, ≥2 s between requests with jitter, exponential backoff on 429/5xx (honours `Retry-After`), gzip cache in `data/cache/` with ETag revalidation, checkpoint per listing page. ETHGlobal has no robots.txt (404) at the time of writing. The original [ethglobal-explorer](https://github.com/MattWong-ca/ethglobal-explorer) repo has no license file, so no code or data was copied; only the idea of reading prize logos from showcase cards was reused.

## Layout

```
ingest/        Python crawler, parser, schema, verify (stdlib only)
data/          explorer.db (+ cache/, ignored by git)
src/lib/       db access (node:sqlite), filters, sponsor intel, notes
src/app/       pages + API routes (/api/search, /api/projects/[uuid], /api/projects/batch)
tests/         filter unit tests (node --test)
reference/     sponsor briefs used to cross-check current tracks
```

Requires Node 22.13+ (built-in `node:sqlite`) and Python 3.10+.
