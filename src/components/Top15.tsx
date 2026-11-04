"use client";

import { useState } from "react";
import { CaretDown, Lightbulb, MapPin, Trophy, UserFocus, Warning } from "@phosphor-icons/react";
import type { Insights, ResolvedIdea } from "@/lib/top15-data";
import { SPONSOR_BY_ID } from "@/lib/sponsors";
import { AwardChip, FinalistBadge, Swatch } from "./Badges";
import { ProjectDrawer } from "./ProjectDrawer";

const money = (n: number | null | undefined) => (n == null ? "—" : `$${Math.round(n).toLocaleString("en-US")}`);
const pct = (x: number) => `${Math.round(x * 100)}%`;

const CROWD: Record<ResolvedIdea["crowding"], string> = {
  Open: "border-ok/40 text-ok",
  Light: "border-ok/30 text-ok",
  Busy: "border-warn/40 text-warn",
  Crowded: "border-danger/40 text-danger",
};

export function Top15View({ ideas, insights: s }: { ideas: ResolvedIdea[]; insights: Insights }) {
  const [open, setOpen] = useState<string | null>(null);
  const maxTheme = Math.max(...s.themes.map((t) => t.y2026), 1);
  const P = ({ id, children }: { id: string; children: React.ReactNode }) => (
    <button onClick={() => setOpen(id)} className="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink">
      {children}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pb-20 pt-6 sm:px-6">
      <header className="max-w-[78ch]">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Top 15 builds for ETHGlobal Mumbai 2026</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
          Ranked from <b className="tnum font-semibold">{s.projects}</b> verified finalists and bounty winners and the 41 tracks on the current Mumbai prizes page.
          Every idea targets only from-scratch tracks ({money(s.scratchPool)} of the pool), stays within ETHGlobal&apos;s three partner-prize picks, and cites the
          past winners it learns from. Prize values come from the official page; crowding counts are computed live from the dataset.
        </p>
        <p className="mt-2 text-[12.5px] text-faint">
          Analysis and suggestions, not official guidance. Placements are not guaranteed; sponsors pay at their discretion.
        </p>
      </header>

      {/* findings */}
      <section className="mt-8">
        <h2 className="text-[15px] font-semibold">What the data says</h2>
        <div className="mt-3 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          <Finding title="Finalists are not prize collectors">
            <span className="tnum">{s.finalists - s.finalistsWithWin}</span> of <span className="tnum">{s.finalists}</span> finalists ({pct((s.finalists - s.finalistsWithWin) / s.finalists)}) won no
            prize from the 12 sponsors. Finalists average <span className="tnum">{s.avgWinsFinalist.toFixed(2)}</span> allowlisted prizes against{" "}
            <span className="tnum">{s.avgWinsOther.toFixed(2)}</span> for other winners. Depth on one product beats breadth across sponsors.
          </Finding>
          <Finding title="Three-sponsor wins are rare and share one shape">
            Only <span className="tnum">{s.triple.length}</span> of {s.projects} projects won three of these sponsors:{" "}
            {s.triple.map((p, i) => (
              <span key={p.uuid}>
                <P id={p.uuid}>{p.name}</P>
                {i < s.triple.length - 1 ? ", " : ""}
              </span>
            ))}
            . Each pairs a World human check with a payment rail (Arc or Hedera).
          </Finding>
          <Finding title="Finalists explain more and ship demos">
            Median “How it&apos;s made” is <span className="tnum">{s.howMadeFinalist.toLocaleString()}</span> characters for finalists against{" "}
            <span className="tnum">{s.howMadeOther.toLocaleString()}</span> for others; <span className="tnum">{pct(s.demoFinalist)}</span> of finalists link a live demo
            (others <span className="tnum">{pct(s.demoOther)}</span>) and <span className="tnum">{pct(s.repoFinalist)}</span> link source code.
          </Finding>
          <Finding title="What finalists build with">
            Over-represented among finalists versus other winners:{" "}
            {s.techLift.map((t, i) => (
              <span key={t.tech}>
                {t.tech} <span className="tnum text-faint">{t.lift.toFixed(1)}×</span>
                {i < s.techLift.length - 1 ? ", " : "."}
              </span>
            ))}
          </Finding>
          <Finding title="Sponsors that win together">
            Most common prize pairs among verified winners. World or ENS sits in{" "}
            <span className="tnum">{s.pairs.filter((x) => [x.a, x.b].some((id) => id === "world" || id === "ens")).length}</span> of the top {s.pairs.length}.
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {s.pairs.map((x) => (
                <span key={x.a + x.b} className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-[1px] text-[12px]">
                  <Swatch id={x.a} /> {SPONSOR_BY_ID[x.a].short} + <Swatch id={x.b} /> {SPONSOR_BY_ID[x.b].short}
                  <span className="tnum text-faint">{x.n}</span>
                </span>
              ))}
            </span>
          </Finding>
          <Finding title="Four sponsors have no track record">
            {s.noHistory.map((id, i) => (
              <span key={id}>
                {SPONSOR_BY_ID[id].name}
                {i < s.noHistory.length - 2 ? ", " : i === s.noHistory.length - 2 ? " and " : ""}
              </span>
            ))}{" "}
            have no prizes in any crawled event, together {money(s.pool.filter((p) => s.noHistory.includes(p.sponsorId)).reduce((a, p) => a + p.scratch, 0))} of
            from-scratch prizes. Their briefs ask for specific files and proofs (Arkiv&apos;s /arkiv docs, Whitechain&apos;s USDT on chain 1874, EF&apos;s CROPS section), which
            thins the field of complete submissions.
          </Finding>
        </div>
      </section>

      {/* crowding chart */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold">How crowded each theme is</h2>
          <p className="text-[12px] text-faint">Verified projects whose own write-up matches the theme. Finalist rate = finalists ÷ 2025–26 matches.</p>
        </div>
        <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-surface scroll-thin">
          <table className="w-full min-w-[640px] border-collapse text-[12.5px]">
            <thead className="text-[11.5px] text-muted">
              <tr className="border-b border-line">
                <th className="px-3 py-2 text-left font-medium">Theme</th>
                <th className="w-[42%] px-3 py-2 text-left font-medium">2026 projects</th>
                <th className="px-3 py-2 text-right font-medium">2025</th>
                <th className="px-3 py-2 text-right font-medium">Finalists</th>
                <th className="px-3 py-2 text-right font-medium">Finalist rate</th>
              </tr>
            </thead>
            <tbody>
              {s.themes.map((t) => {
                const rate = t.total ? t.finalists / t.total : 0;
                return (
                  <tr key={t.label} className="border-b border-line last:border-0">
                    <td className="px-3 py-1.5 text-ink-2">{t.label}</td>
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-sm bg-surface-2">
                          <div className="h-2 rounded-sm bg-accent/70" style={{ width: `${(t.y2026 / maxTheme) * 100}%` }} />
                        </div>
                        <span className="tnum w-8 text-right">{t.y2026}</span>
                      </div>
                    </td>
                    <td className="tnum px-3 py-1.5 text-right text-muted">{t.y2025}</td>
                    <td className="tnum px-3 py-1.5 text-right">{t.finalists}</td>
                    <td className={`tnum px-3 py-1.5 text-right ${t.total >= 5 && rate >= 0.25 ? "font-semibold text-gold" : "text-muted"}`}>{t.total ? pct(rate) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 text-[12px] text-faint">Gold marks themes where at least a quarter of matching projects became finalists (minimum five projects).</p>
      </section>

      {/* rules */}
      <section className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h2 className="text-[15px] font-semibold">Rules that shape every stack</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
            <li>Three partner-prize picks per project. Arkiv&apos;s tracks plus its Swarm bonus count as one pick.</li>
            <li>Ethereum Foundation places a project in at most one EF prize. Arkiv awards one track per team (the Swarm bonus can stack).</li>
            <li>From-scratch (Classic) projects cannot use pre-existing project code; Continuity-only tracks are excluded from this list.</li>
            <li>Every Arc prize must start in Arc Studio and include a shareable Studio URL and an architecture diagram.</li>
            <li>Whitechain needs verified contracts on Whitechain Sepolia (1874) and a payment in its test USDT in the main flow.</li>
            <li>Uniswap needs FEEDBACK.md plus its feedback form; 1inch needs steady commit history; 0G needs request IDs; Hedera needs a settled transaction id and HashScan link; World needs a denied path and backend validation; Definitive needs the video posted on X and Discord.</li>
          </ul>
        </div>
        <div>
          <h2 className="text-[15px] font-semibold">How the 15 were chosen</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
            <li>Start from a current track whose judging criteria are explicit, then find the verified winners closest to it.</li>
            <li>Prefer themes with a high finalist rate or no precedent at all; avoid crowded shapes unless the angle is new.</li>
            <li>Stack only sponsors that are technically load-bearing in the same flow, preferring pairs that already co-won.</li>
            <li>Require a demo moment a judge can see in under a minute, and a plan that fits 36 hours.</li>
            <li>Rank by finalist potential first, then prize ceiling, then build risk.</li>
          </ul>
        </div>
      </section>

      {/* overview */}
      <section className="mt-10">
        <h2 className="text-[15px] font-semibold">The ranking</h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-line scroll-thin">
          <table className="w-full min-w-[760px] border-collapse text-[13px]">
            <thead className="bg-surface-2 text-[11.5px] text-muted">
              <tr>
                <th className="w-10 px-3 py-2 text-right font-medium">#</th>
                <th className="px-3 py-2 text-left font-medium">Idea</th>
                <th className="px-3 py-2 text-left font-medium">Prize stack</th>
                <th className="px-3 py-2 text-right font-medium">1st-place ceiling</th>
                <th className="px-3 py-2 text-left font-medium">Theme crowding</th>
                <th className="px-3 py-2 text-left font-medium">Build</th>
              </tr>
            </thead>
            <tbody>
              {ideas.map((i) => (
                <tr key={i.slug} className="border-t border-line bg-surface">
                  <td className="tnum px-3 py-2 text-right text-faint">{i.rank}</td>
                  <td className="px-3 py-2">
                    <a href={`#${i.slug}`} className="font-semibold text-ink hover:underline">
                      {i.name}
                    </a>
                    <div className="line-clamp-1 text-[12px] text-muted">{i.oneLiner}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                      {i.sponsors.map((id) => (
                        <span key={id} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] text-ink-2">
                          <Swatch id={id} /> {SPONSOR_BY_ID[id].short}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="tnum px-3 py-2 text-right font-medium">{money(i.ceiling)}</td>
                  <td className="px-3 py-2">
                    <Crowd i={i} />
                  </td>
                  <td className="px-3 py-2 text-[12px] text-muted">{i.difficulty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 text-[12px] text-faint">Ceiling = sum of the best listed placement on each targeted track. Crowding = verified 2025–26 projects whose write-up matches the idea&apos;s theme (open 0, light ≤12, busy ≤45, crowded above).</p>
      </section>

      {/* ideas */}
      <div className="mt-10 space-y-8">
        {ideas.map((i) => (
          <IdeaCard key={i.slug} i={i} onOpen={setOpen} />
        ))}
      </div>

      {open && <ProjectDrawer key={open} uuid={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Finding({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{children}</p>
    </div>
  );
}

function Crowd({ i }: { i: ResolvedIdea }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[12px]">
      <span className={`rounded border px-1.5 py-[1px] font-medium ${CROWD[i.crowding]}`}>{i.crowding}</span>
      <span className="tnum text-faint">
        {i.theme.y2026} in 2026 · {i.theme.y2025} in 2025 · {i.theme.finalists} finalists
      </span>
    </span>
  );
}

function IdeaCard({ i, onOpen }: { i: ResolvedIdea; onOpen: (id: string) => void }) {
  return (
    <article id={i.slug} className="scroll-mt-16 rounded-xl border border-line bg-surface">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-line px-5 py-4">
        <span className="tnum pt-0.5 text-[28px] font-semibold leading-none tracking-[-0.03em] text-line-strong" aria-label={`Rank ${i.rank}`}>
          {String(i.rank).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{i.name}</h2>
          <p className="mt-0.5 max-w-[80ch] text-[13.5px] text-ink-2">{i.oneLiner}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Crowd i={i} />
            <span className="rounded border border-line px-1.5 py-[1px] text-[12px] text-muted">Build: {i.difficulty}</span>
            {i.local && (
              <span className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-[1px] text-[12px] text-muted" title={i.local}>
                <MapPin size={12} /> Mumbai angle
              </span>
            )}
          </div>
        </div>
        <div className="flex w-full items-baseline gap-2 sm:block sm:w-auto sm:text-right">
          <div className="tnum text-[18px] font-semibold">{money(i.ceiling)}</div>
          <div className="text-[11.5px] text-faint">1st-place ceiling</div>
        </div>
      </header>

      <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {i.problem && (
            <section className="mb-5 rounded-lg border border-line bg-surface-2/60 px-4 py-3">
              <h3 className="text-[13px] font-semibold">The problem</h3>
              <dl className="mt-2 grid gap-x-3 gap-y-1.5 text-[13px] sm:grid-cols-[92px_minmax(0,1fr)]">
                <dt className="text-muted">Who has it</dt>
                <dd className="text-ink-2">{i.problem.who}</dd>
                <dt className="text-muted">What hurts</dt>
                <dd className="text-ink-2">{i.problem.pain}</dd>
                <dt className="text-muted">Today</dt>
                <dd className="text-ink-2">{i.problem.today}</dd>
              </dl>
            </section>
          )}
          <h3 className="mb-1.5 text-[13px] font-semibold">The build</h3>
          <p className="max-w-[72ch] font-serif text-[16px] leading-[1.6] text-ink">{i.pitch}</p>
          {i.local && <p className="mt-2 text-[12.5px] text-muted">{i.local}</p>}

          <h3 className="mt-5 flex items-center gap-1.5 text-[13px] font-semibold">
            <Trophy size={14} className="text-gold" /> Why it can win
          </h3>
          <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
            {i.why.map((w, k) => (
              <li key={k}>{w}</li>
            ))}
          </ul>

          <div className="mt-4 rounded-md border-l-2 border-accent bg-accent-soft/50 px-3 py-2 text-[13px] text-ink-2">
            <span className="font-semibold text-ink">What is new: </span>
            {i.gap}
          </div>
        </div>

        <aside className="min-w-0 space-y-4">
          <div className="rounded-lg border border-line">
            <div className="flex items-baseline justify-between border-b border-line bg-surface-2 px-3 py-2 text-[12.5px]">
              <span className="font-semibold">Prize stack · {i.tracks.length} of 3 picks</span>
              <span className="tnum text-muted">{money(i.ceiling)}</span>
            </div>
            <ul className="divide-y divide-line">
              {i.tracks.map((t) => (
                <li key={t.uuid} className="px-3 py-2.5">
                  <div className="flex items-baseline gap-2">
                    <Swatch id={t.sponsorId} />
                    <span className="font-medium">{SPONSOR_BY_ID[t.sponsorId].name}</span>
                    <span className="tnum ml-auto text-[12px] text-muted" title={`Track total ${money(t.total)}, ${t.winners} paid placements`}>
                      best {money(t.top)} · {t.winners} paid
                    </span>
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-ink-2">
                    {t.emoji ? `${t.emoji} ` : ""}
                    {t.name}
                  </div>
                  <div className="mt-1 text-[12px] text-muted">{t.role}</div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[12.5px] font-semibold text-muted">Verified precedents to study</h3>
            <ul className="mt-1.5 space-y-2">
              {i.precedents.map(({ p, note }) => (
                <li key={p.uuid} className="text-[12.5px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button onClick={() => onOpen(p.uuid)} className="font-medium text-ink hover:underline">
                      {p.name}
                    </button>
                    {p.isFinalist && <FinalistBadge compact />}
                    {p.awards
                      .filter((a) => a.kind === "sponsor")
                      .map((a, k) => (
                        <AwardChip key={k} a={a} />
                      ))}
                    <span className="text-faint">{p.eventName.replace(/^ETHGlobal /, "")}</span>
                  </div>
                  <div className="text-muted">{note}</div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {i.useCases.length > 0 && (
        <section className="border-t border-line px-5 py-5">
          <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
            <UserFocus size={15} className="text-accent" /> Use cases
          </h3>
          <ul className="mt-2.5 grid gap-3 md:grid-cols-3">
            {i.useCases.map((u, k) => (
              <li key={k} className="flex min-w-0 flex-col rounded-lg border border-line bg-bg px-3.5 py-3">
                <span className="text-[12.5px] font-semibold text-ink">{u.who}</span>
                <p className="mt-1 text-[13px] text-ink-2">{u.scenario}</p>
                <p className="mt-2 border-t border-line pt-2 text-[12.5px] text-muted">
                  <span className="font-medium text-ok">Result: </span>
                  {u.outcome}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-[13px] font-medium text-ink hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
          <CaretDown size={14} className="text-faint transition-transform group-open:rotate-180" />
          Build plan: architecture, 36 hours, demo, qualification checklist, risks
        </summary>
        <div className="grid gap-6 px-5 pb-5 pt-1 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="text-[12.5px] font-semibold text-muted">Architecture</h3>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
              {i.build.map((b, k) => (
                <li key={k}>{b}</li>
              ))}
            </ul>
            <h3 className="mt-5 text-[12.5px] font-semibold text-muted">Demo moment</h3>
            <p className="mt-1.5 flex gap-2 text-[13px] text-ink-2">
              <Lightbulb size={15} className="mt-0.5 shrink-0 text-gold" />
              {i.demo}
            </p>
          </div>
          <div className="min-w-0">
            <h3 className="text-[12.5px] font-semibold text-muted">36-hour plan</h3>
            <ol className="mt-1.5 space-y-1.5 text-[13px]">
              {i.plan.map((s, k) => (
                <li key={k} className="grid grid-cols-[64px_1fr] gap-2">
                  <span className="tnum text-[12px] font-medium text-accent">{s.when}</span>
                  <span className="text-ink-2">{s.what}</span>
                </li>
              ))}
            </ol>
            <h3 className="mt-5 text-[12.5px] font-semibold text-muted">Qualification checklist</h3>
            <ul className="mt-1.5 space-y-1.5 text-[13px] text-ink-2">
              {i.checklist.map((c, k) => (
                <li key={k} className="flex gap-2">
                  <span className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-[3px] border border-line-strong" />
                  {c}
                </li>
              ))}
            </ul>
            <h3 className="mt-5 text-[12.5px] font-semibold text-muted">Risks</h3>
            <ul className="mt-1.5 space-y-1.5 text-[13px] text-ink-2">
              {i.risks.map((r, k) => (
                <li key={k} className="flex gap-2">
                  <Warning size={14} className="mt-0.5 shrink-0 text-warn" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </article>
  );
}
