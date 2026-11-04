"use client";

import { useState } from "react";
import { ArrowSquareOut, CaretDown, Lightbulb, Plus, Star, Trophy, Warning } from "@phosphor-icons/react";
import type { ResolvedRemix } from "@/lib/remixes-data";
import type { SOURCES } from "@/lib/remixes";
import { SPONSOR_BY_ID } from "@/lib/sponsors";
import { AwardChip, FinalistBadge, Swatch } from "./Badges";
import { ProjectDrawer } from "./ProjectDrawer";

const money = (n: number | null | undefined) => (n == null ? "—" : `$${Math.round(n).toLocaleString("en-US")}`);

function seen(r: ResolvedRemix) {
  const t = r.check.total;
  if (t === 0) return { label: "Not yet at ETHGlobal", cls: "border-ok/40 text-ok" };
  if (t <= 5) return { label: "Rare at ETHGlobal", cls: "border-ok/30 text-ok" };
  if (t <= 20) return { label: "Some precedent", cls: "border-warn/40 text-warn" };
  return { label: "Common at ETHGlobal", cls: "border-danger/40 text-danger" };
}

export function RemixesView({ remixes, sources }: { remixes: ResolvedRemix[]; sources: typeof SOURCES }) {
  const [open, setOpen] = useState<string | null>(null);
  const picks = remixes.filter((r) => r.pick);

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pb-20 pt-6 sm:px-6">
      <header className="max-w-[80ch]">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Winner remixes for Mumbai 2026</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
          {remixes.length} projects that won at other 2025–2026 hackathons, rebuilt for ETHGlobal Mumbai: keep the core idea, add one feature, and aim it at specific
          Mumbai tracks. Prize values come from the official Mumbai prizes page. The “at ETHGlobal” check runs live against our verified ETHGlobal winners to show
          whether judges there have already seen the shape.
        </p>
        <p className="mt-2 text-[12.5px] text-faint">Analysis and suggestions. Each stack stays within three partner-prize picks and uses only from-scratch tracks.</p>
      </header>

      <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <h2 className="text-[14px] font-semibold">Where the winners come from</h2>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {sources.map((s) => (
              <li key={s.url} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3.5 py-2.5 text-[13px]">
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-ink hover:underline">
                  {s.name} <ArrowSquareOut size={12} className="text-faint" />
                </a>
                <span className="text-muted">{s.when}</span>
                <span className="tnum ml-auto text-[12px] text-faint">{s.scale}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-[14px] font-semibold">What this does not cover</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
            <li>Devfolio&apos;s connector needs authorization in this workspace, so Devfolio events were read from public pages only.</li>
            <li>ETHIndiaVilla 2025 (Bengaluru, 30 Nov–1 Dec) has no public winners list; only the event page and its prize pool are published.</li>
            <li>Base Batches 2025 lists regional winners but not demo-day funding awards, so it is not used as a source here.</li>
          </ul>
        </div>
      </section>

      {picks.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-center gap-1.5 text-[14px] font-semibold">
            <Star size={15} weight="fill" className="text-gold" /> Top picks
          </h2>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {picks.map((r) => (
              <a key={r.slug} href={`#${r.slug}`} className="flex flex-col rounded-lg border border-gold-line bg-gold-soft/50 px-3.5 py-3 hover:border-gold">
                <span className="font-semibold text-ink">{r.name}</span>
                <span className="text-[12px] text-muted">from {r.source.project}</span>
                <span className="mt-1.5 text-[12.5px] text-ink-2">{r.pick}</span>
                <span className="tnum mt-auto pt-2 text-[12.5px] font-medium">{money(r.ceiling)}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-[14px] font-semibold">All remixes</h2>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line scroll-thin">
          <table className="w-full min-w-[820px] border-collapse text-[13px]">
            <thead className="bg-surface-2 text-[11.5px] text-muted">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Remix</th>
                <th className="px-3 py-2 text-left font-medium">Original winner</th>
                <th className="px-3 py-2 text-left font-medium">Mumbai prizes</th>
                <th className="px-3 py-2 text-right font-medium">Best total</th>
                <th className="px-3 py-2 text-left font-medium">At ETHGlobal</th>
              </tr>
            </thead>
            <tbody>
              {remixes.map((r) => {
                const s = seen(r);
                return (
                  <tr key={r.slug} className="border-t border-line bg-surface align-top">
                    <td className="px-3 py-2">
                      <a href={`#${r.slug}`} className="font-semibold text-ink hover:underline">
                        {r.name}
                      </a>
                      {r.pick && <Star size={12} weight="fill" className="ml-1 inline text-gold" aria-label="Top pick" />}
                    </td>
                    <td className="px-3 py-2 text-[12.5px]">
                      <span className="font-medium">{r.source.project}</span>
                      <div className="text-muted">
                        {r.source.event} · {r.source.placement}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-x-2.5 gap-y-1">
                        {r.sponsors.map((id) => (
                          <span key={id} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] text-ink-2">
                            <Swatch id={id} /> {SPONSOR_BY_ID[id].short}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="tnum px-3 py-2 text-right font-medium">{money(r.ceiling)}</td>
                    <td className="px-3 py-2">
                      <span className={`whitespace-nowrap rounded border px-1.5 py-[1px] text-[12px] font-medium ${s.cls}`}>{s.label}</span>
                      <div className="tnum mt-1 text-[11.5px] text-faint">
                        {r.check.total} matches · {r.check.finalists} finalists
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 text-[12px] text-faint">Best total = sum of the top listed placement on each targeted Mumbai track. Matches = verified 2025–26 ETHGlobal winners whose own write-up fits the theme.</p>
      </section>

      <div className="mt-10 space-y-8">
        {remixes.map((r) => (
          <RemixCard key={r.slug} r={r} onOpen={setOpen} />
        ))}
      </div>

      {open && <ProjectDrawer key={open} uuid={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function RemixCard({ r, onOpen }: { r: ResolvedRemix; onOpen: (id: string) => void }) {
  const s = seen(r);
  return (
    <article id={r.slug} className="scroll-mt-16 rounded-xl border border-line bg-surface">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-line px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{r.name}</h2>
            {r.pick && (
              <span className="inline-flex items-center gap-1 rounded border border-gold-line bg-gold-soft px-1.5 py-[1px] text-[12px] font-medium text-gold">
                <Star size={11} weight="fill" /> Top pick
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`rounded border px-1.5 py-[1px] text-[12px] font-medium ${s.cls}`}>{s.label}</span>
            <span className="tnum text-[12px] text-faint">
              {r.check.total} ETHGlobal matches for “{r.check.label}” · {r.check.finalists} finalists
            </span>
          </div>
        </div>
        <div className="flex w-full items-baseline gap-2 sm:block sm:w-auto sm:text-right">
          <div className="tnum text-[18px] font-semibold">{money(r.ceiling)}</div>
          <div className="text-[11.5px] text-faint">best total</div>
        </div>
      </header>

      <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <section className="rounded-lg border border-line bg-surface-2/60 px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
                <Trophy size={14} className="text-gold" /> Original winner
              </h3>
              <a href={r.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline">
                Official announcement <ArrowSquareOut size={11} />
              </a>
            </div>
            <p className="mt-1.5 text-[13px] text-ink">
              <span className="font-semibold">{r.source.project}</span>
              <span className="text-muted">
                {" "}
                · {r.source.event} · {r.source.placement}
                {r.source.prize ? ` · ${r.source.prize}` : ""}
              </span>
            </p>
            <p className="mt-1 text-[13px] text-ink-2">{r.source.summary}</p>
          </section>

          <h3 className="mb-1.5 mt-5 text-[13px] font-semibold">The Mumbai version</h3>
          <p className="max-w-[72ch] font-serif text-[16px] leading-[1.6] text-ink">{r.pitch}</p>

          <div className="mt-4 flex gap-2 rounded-md border-l-2 border-accent bg-accent-soft/50 px-3 py-2 text-[13px] text-ink-2">
            <Plus size={15} weight="bold" className="mt-0.5 shrink-0 text-accent" />
            <span>
              <span className="font-semibold text-ink">The extra feature: </span>
              {r.extra}
            </span>
          </div>

          <h3 className="mt-5 text-[13px] font-semibold">Why it can win</h3>
          <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
            {r.why.map((w, k) => (
              <li key={k}>{w}</li>
            ))}
          </ul>
        </div>

        <aside className="min-w-0 space-y-4">
          <div className="rounded-lg border border-line">
            <div className="flex items-baseline justify-between border-b border-line bg-surface-2 px-3 py-2 text-[12.5px]">
              <span className="font-semibold">Mumbai prizes · {r.tracks.length} of 3 picks</span>
              <span className="tnum text-muted">{money(r.ceiling)}</span>
            </div>
            <ul className="divide-y divide-line">
              {r.tracks.map((t) => (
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

          {r.precedents.length > 0 && (
            <div>
              <h3 className="text-[12.5px] font-semibold text-muted">Closest verified ETHGlobal projects</h3>
              <ul className="mt-1.5 space-y-2">
                {r.precedents.map(({ p, note }) => (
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
          )}
        </aside>
      </div>

      <details className="group border-t border-line">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-[13px] font-medium text-ink hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
          <CaretDown size={14} className="text-faint transition-transform group-open:rotate-180" />
          How to build it, the demo moment and risks
        </summary>
        <div className="grid gap-6 px-5 pb-5 pt-1 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="text-[12.5px] font-semibold text-muted">Build</h3>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
              {r.build.map((b, k) => (
                <li key={k}>{b}</li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h3 className="text-[12.5px] font-semibold text-muted">Demo moment</h3>
            <p className="mt-1.5 flex gap-2 text-[13px] text-ink-2">
              <Lightbulb size={15} className="mt-0.5 shrink-0 text-gold" />
              {r.demo}
            </p>
            <h3 className="mt-5 text-[12.5px] font-semibold text-muted">Risks</h3>
            <ul className="mt-1.5 space-y-1.5 text-[13px] text-ink-2">
              {r.risks.map((x, k) => (
                <li key={k} className="flex gap-2">
                  <Warning size={14} className="mt-0.5 shrink-0 text-warn" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </article>
  );
}
