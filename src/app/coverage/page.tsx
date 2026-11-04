import { getCoverage, getMeta } from "@/lib/db";
import { SPONSORS } from "@/lib/sponsors";
import { Swatch } from "@/components/Badges";

export const dynamic = "force-dynamic";
const SCOPE_START = "2025-04-01";
export const metadata = { title: "Coverage · Winner Intelligence" };

type Row = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0);

function fmt(iso: unknown) {
  if (!iso) return "—";
  return new Date(String(iso)).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

export default function CoveragePage() {
  const c = getCoverage();
  const meta = getMeta();
  if (!c) return <div className="p-8 text-muted">No database yet. Run `npm run ingest:2026`.</div>;
  const events = c.events as Row[];
  const finished = events.filter((e) => e.status === "finished");
  const crawled = finished.filter((e) => n(e.listing_complete));
  // Research scope agreed for Mumbai prep: every 2026 event + 2025 back to ETHGlobal Taipei (Apr 2025).
  const inScope = (e: Row) => String(e.start_time ?? "") >= SCOPE_START;
  const pending = finished.filter((e) => inScope(e) && !n(e.listing_complete));
  const outOfScope = finished.filter((e) => !inScope(e) && !n(e.listing_complete));
  const years = [...new Set(crawled.map((e) => n(e.year)))].sort((a, b) => b - a);
  const bySponsor = c.bySponsor as Row[];
  const sYears = [...new Set(bySponsor.map((r) => n(r.year)))].sort((a, b) => b - a);
  const mumbai = events.find((e) => e.slug === "mumbai");

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6">
      <h1 className="text-[19px] font-semibold tracking-[-0.015em]">Data coverage and verification</h1>
      <p className="mt-1 max-w-[72ch] text-[13px] text-muted">
        Every record comes from the official ETHGlobal showcase. A project is included only if its official page lists an ETHGlobal finalist award or a
        prize from one of the 12 Mumbai sponsors, matched by ETHGlobal organization ID. Other sponsors’ prizes are stored for audit but never shown.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-5">
        <Stat label="Verified projects" value={meta.total} />
        <Stat label="Finalists" value={meta.finalists} />
        <Stat label="Allowlisted bounty winners" value={meta.bountyWinners} />
        <Stat label="Finalist and bounty winner" value={meta.both} />
        <Stat label="Events fully crawled" value={`${crawled.length} of ${finished.length}`} />
      </div>

      <div className="mt-4 rounded-lg border border-line bg-surface px-4 py-3 text-[13px]">
        <p>
          <span className="font-medium">Years with crawled events:</span> {years.join(", ") || "none"}.{" "}
          {pending.length > 0 ? (
            <>
              <span className="font-medium text-warn">{pending.length} in-scope events still crawling</span>
              <span className="text-muted"> ({pending.map((e) => String(e.name).replace(/^ETHGlobal /, "")).join(", ")}); counts for them are incomplete.</span>
            </>
          ) : (
            <span className="text-ok">All in-scope events are crawled.</span>
          )}
        </p>
        <p className="mt-1 text-muted">
          Scope: every finished 2026 event plus 2025 back to ETHGlobal Taipei (April 2025). {outOfScope.length} older events (Agentic Ethereum and
          everything before) are intentionally not crawled; run `npm run ingest:all` to backfill them.
        </p>
        {mumbai && (
          <p className="mt-1 text-muted">
            ETHGlobal Mumbai 2026 is <span className="font-medium text-ink">{String(mumbai.status)}</span>; it is used only for current prize tracks and never shown as a
            past winning event.
          </p>
        )}
      </div>

      <h2 className="mt-8 text-[14px] font-semibold">Allowlisted sponsor prizes by year</h2>
      <div className="mt-2 overflow-x-auto rounded-lg border border-line scroll-thin">
        <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
          <thead className="bg-surface-2 text-[12px] text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Sponsor</th>
              {sYears.map((y) => (
                <th key={y} className="px-3 py-2 text-right font-medium">
                  {y}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-medium">Total prizes</th>
            </tr>
          </thead>
          <tbody>
            {SPONSORS.map((s) => {
              const rows = bySponsor.filter((r) => r.sponsor_id === s.id);
              const total = rows.reduce((a, r) => a + n(r.n), 0);
              return (
                <tr key={s.id} className="border-t border-line bg-surface">
                  <td className="px-3 py-1.5">
                    <span className="inline-flex items-center gap-2">
                      <Swatch id={s.id} /> {s.name}
                    </span>
                  </td>
                  {sYears.map((y) => {
                    const r = rows.find((x) => n(x.year) === y);
                    return (
                      <td key={y} className={`tnum px-3 py-1.5 text-right ${r ? "" : "text-faint"}`}>
                        {r ? n(r.n) : "0"}
                      </td>
                    );
                  })}
                  <td className="tnum px-3 py-1.5 text-right font-medium">{total}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-[12px] text-faint">Zero means no prize from that sponsor was found in crawled events — often because the sponsor did not sponsor those events.</p>

      <h2 className="mt-8 text-[14px] font-semibold">Events</h2>
      <div className="mt-2 overflow-x-auto rounded-lg border border-line scroll-thin">
        <table className="w-full min-w-[980px] border-collapse text-left text-[12.5px]">
          <thead className="bg-surface-2 text-[11.5px] text-muted">
            <tr>
              {["Event", "Status", "Listed projects", "With any prize", "Candidates", "Pages parsed", "Included", "Finalists", "Bounty winners", "Allowlisted prizes", "No code", "No demo", "No video", "Needs review", "Listed at (UTC)"].map((h, i) => (
                <th key={h} className={`px-2.5 py-2 font-medium ${i > 1 && i < 14 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => {
              const done = n(e.listing_complete);
              return (
                <tr key={String(e.slug)} className={`border-t border-line ${done ? "bg-surface" : "text-faint"}`}>
                  <td className="px-2.5 py-1.5">
                    <a className="hover:underline" href={`https://ethglobal.com/showcase?events=${e.slug}`} target="_blank" rel="noreferrer">
                      {String(e.name)}
                    </a>
                  </td>
                  <td className="px-2.5 py-1.5">
                    {e.status !== "finished" ? String(e.status) : done ? <span className="text-ok">crawled</span> : n(e.listing_pages) ? <span className="text-warn">partial</span> : inScope(e) ? <span className="text-warn">queued</span> : "out of scope"}
                  </td>
                  {[e.projects_listed, e.projects_with_prizes, e.candidates, e.fetched, e.included, e.finalists, e.winners, e.sponsor_awards, e.no_code, e.no_demo, e.no_video, e.needs_review].map((v, i) => (
                    <td key={i} className="tnum px-2.5 py-1.5 text-right">
                      {done || n(v) ? n(v) : "—"}
                    </td>
                  ))}
                  <td className="px-2.5 py-1.5">{fmt(e.last_listed_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 max-w-[80ch] text-[12px] text-faint">
        “Candidates” are listed projects whose prize logos include ETHGlobal or an allowlisted sponsor; only those pages are fetched. “Included” requires an
        official finalist award or allowlisted sponsor prize on the project page itself. ETHGlobal’s showcase starts at HackMoney 2020; prize data appears from
        2021 onward.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-[14px] font-semibold">Failed or incomplete fetches</h2>
          {(c.failures as Row[]).length === 0 ? (
            <p className="mt-2 text-[13px] text-muted">None outstanding. Failed pages are retried on the next run.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface text-[12.5px]">
              {(c.failures as Row[]).map((f) => (
                <li key={String(f.url)} className="px-3 py-2">
                  <a href={String(f.url)} className="text-accent hover:underline" target="_blank" rel="noreferrer">
                    {String(f.url)}
                  </a>
                  <div className="text-muted">
                    {String(f.kind)} · {String(f.error).slice(0, 160)} · attempts {n(f.attempts)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="text-[14px] font-semibold">Recent ingest runs</h2>
          <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-surface text-[12.5px]">
            {(c.runs as Row[]).map((r) => (
              <li key={n(r.id)} className="grid grid-cols-[1fr_auto] gap-2 px-3 py-2">
                <div>
                  <code className="text-ink-2">{String(r.args)}</code>
                  <div className="text-muted">
                    {fmt(r.started_at)} · {String(r.status)} · {n(r.network_requests)} requests, {n(r.cache_hits)} cached, {n(r.projects_fetched)} pages parsed
                  </div>
                </div>
                <span className={n(r.errors) ? "text-warn" : "text-faint"}>{n(r.errors)} errors</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <div className="tnum text-[20px] font-semibold tracking-[-0.02em]">{value}</div>
      <div className="text-[12px] text-muted">{label}</div>
    </div>
  );
}
