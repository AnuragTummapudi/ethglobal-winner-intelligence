"use client";

import { useEffect, useState } from "react";
import { ArrowSquareOut, CaretDown, ClockCounterClockwise, Info, Lightbulb, ListChecks, Trophy } from "@phosphor-icons/react";
import type { SponsorIntel } from "@/lib/intel";
import { SPONSOR_BY_ID } from "@/lib/sponsors";
import { Swatch, FinalistBadge } from "./Badges";
import { ProjectDrawer } from "./ProjectDrawer";

const money = (n: number | null) => (n == null ? "—" : `$${n.toLocaleString("en-US")}`);

function Lines({ text }: { text: string | null }) {
  if (!text) return null;
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^[-*•✅📍📦\s]+/u, "").trim())
    .filter(Boolean);
  return (
    <ul className="list-disc space-y-1 pl-4">
      {lines.map((l, i) => (
        <li key={i}>{l}</li>
      ))}
    </ul>
  );
}

export function SponsorIntelView({ intel, mumbaiStatus }: { intel: SponsorIntel[]; mumbaiStatus: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState<string>(intel[0]?.id);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-20% 0px -70% 0px" },
    );
    intel.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [intel]);

  return (
    <div className="flex min-h-0 flex-1">
      <nav className="sticky top-12 hidden h-[calc(100vh-3rem)] w-[220px] shrink-0 overflow-y-auto border-r border-line bg-surface px-3 py-4 lg:block" aria-label="Sponsors">
        <p className="px-2 pb-2 text-[12px] text-faint">12 Mumbai sponsors</p>
        <ul className="space-y-px">
          {intel.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] ${active === s.id ? "bg-surface-2 text-ink" : "text-ink-2 hover:bg-surface-2"}`}
              >
                <Swatch id={s.id} />
                <span className="flex-1 truncate">{s.name}</span>
                <span className="tnum text-[11.5px] text-faint" title="Verified historical prizes in the dataset">
                  {s.history.prizes}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <main className="min-w-0 flex-1">
        <div className="border-b border-line px-4 py-5 sm:px-8">
          <h1 className="text-[19px] font-semibold tracking-[-0.015em]">Sponsor intelligence</h1>
          <p className="mt-1 max-w-[78ch] text-[13px] text-muted">
            Each sponsor has two strictly separate halves. <span className="font-medium text-ink">Mumbai 2026 tracks</span> are the current prize rules, read from
            the official prizes page (event status: {mumbaiStatus}). <span className="font-medium text-ink">Past results</span> are verified historical prizes from
            other events. A historical project linked to a current track only shares its theme; it did not win that track.
          </p>
        </div>

        {intel.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-14 border-b border-line px-4 py-7 sm:px-8">
            <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="flex items-center gap-2 text-[18px] font-semibold tracking-[-0.015em]">
                <Swatch id={s.id} size={10} /> {s.name}
              </h2>
              <span className="tnum text-[13px] text-muted">{money(s.total)} in Mumbai prizes</span>
              <span className="text-[13px] text-faint">
                {s.tracks.length} current track{s.tracks.length === 1 ? "" : "s"} · {s.history.prizes} verified past prize{s.history.prizes === 1 ? "" : "s"}
              </span>
            </header>
            {s.about && <p className="mt-1.5 max-w-[80ch] text-[13px] text-ink-2">{s.about}</p>}

            <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              {/* CURRENT */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
                  <ListChecks size={15} className="text-accent" /> Mumbai 2026 tracks and requirements
                  <a href="https://ethglobal.com/events/mumbai/prizes" target="_blank" rel="noreferrer" className="ml-1 text-[12px] font-normal text-accent hover:underline">
                    official source
                  </a>
                </h3>
                <div className="space-y-2">
                  {s.tracks.map((t) => (
                    <Track key={t.uuid} t={t} onOpen={setOpen} sponsorName={s.name} />
                  ))}
                  {s.tracks.length === 0 && <p className="text-[13px] text-faint">No current tracks found on the official page.</p>}
                </div>
              </div>

              {/* HISTORY */}
              <div className="rounded-lg border border-line bg-surface-2/60 p-4">
                <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <ClockCounterClockwise size={15} /> Past results (verified)
                </h3>
                {s.history.prizes === 0 ? (
                  <p className="mt-2 text-[13px] text-muted">
                    No {s.name} prize appears in the crawled events. This usually means {s.name} did not sponsor those events (or sponsored under a different
                    ETHGlobal organization that has not been verified as the same sponsor). Use the current track rules and adjacent winners instead.
                  </p>
                ) : (
                  <>
                    <p className="mt-1.5 text-[12.5px] text-muted">
                      <span className="tnum font-medium text-ink">{s.history.prizes}</span> prizes to <span className="tnum">{s.history.projects}</span> projects across{" "}
                      {s.history.events.length} event{s.history.events.length === 1 ? "" : "s"}; <span className="tnum">{s.history.firstPlaces}</span> first places;{" "}
                      <span className="tnum">{s.history.finalists}</span> of the winners were also ETHGlobal finalists.
                    </p>

                    <Sub title="Tracks that produced winners">
                      <ul className="space-y-0.5 text-[12.5px]">
                        {s.history.topTracks.map((t, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="tnum w-5 shrink-0 text-right text-faint">{t.n}</span>
                            <span className="min-w-0 flex-1 truncate" title={t.track}>
                              {t.track}
                            </span>
                            <span className="shrink-0 text-faint">{t.event.replace(/^ETHGlobal /, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </Sub>

                    <Sub title="Notable winners">
                      <ul className="space-y-1.5">
                        {s.history.winners.map(({ p, tracks }) => (
                          <li key={p.uuid} className="text-[12.5px]">
                            <button onClick={() => setOpen(p.uuid)} className="font-medium text-ink hover:underline">
                              {p.name}
                            </button>{" "}
                            {p.isFinalist && <FinalistBadge compact />} <span className="text-faint">{p.eventName.replace(/^ETHGlobal /, "")}</span>
                            <div className="truncate text-muted" title={tracks.join("; ")}>
                              {tracks.join("; ")}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </Sub>

                    {s.history.techLift.length > 0 && (
                      <Sub title="Over-represented tech among winners" hint="Share of this sponsor's winners whose write-up mentions it, versus all verified projects.">
                        <div className="flex flex-wrap gap-1">
                          {s.history.techLift.map((t) => (
                            <span key={t.tech} className="rounded border border-line bg-surface px-1.5 py-[1px] text-[12px] text-ink-2" title={`${t.n} winners · ${(t.lift).toFixed(1)}× baseline`}>
                              {t.tech} <span className="tnum text-faint">{Math.round(t.share * 100)}%</span>
                            </span>
                          ))}
                        </div>
                      </Sub>
                    )}

                    {s.history.coSponsors.length > 0 && (
                      <Sub title="Often won together with">
                        <div className="flex flex-wrap gap-2 text-[12.5px]">
                          {s.history.coSponsors.map((c) => (
                            <span key={c.id} className="inline-flex items-center gap-1.5">
                              <Swatch id={c.id} /> {SPONSOR_BY_ID[c.id].name} <span className="tnum text-faint">{c.n}</span>
                            </span>
                          ))}
                        </div>
                      </Sub>
                    )}
                  </>
                )}

                {s.notes && (
                  <div className="mt-4 rounded-md border border-dashed border-line-strong bg-surface p-3">
                    <h4 className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                      <Lightbulb size={14} /> Patterns and inspiration
                      <span className="font-normal text-faint">· analysis, {s.notes.confidence} confidence</span>
                    </h4>
                    <p className="mt-0.5 text-[11.5px] text-faint">{s.notes.basis}</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-[12.5px] text-ink-2">
                      {s.notes.patterns.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[12px] font-medium text-ink">Ideas worth testing for Mumbai</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-[12.5px] text-ink-2">
                      {s.notes.inspiration.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </section>
        ))}
      </main>
      {open && <ProjectDrawer key={open} uuid={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Sub({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <h4 className="mb-1.5 flex items-center gap-1 text-[12px] font-semibold text-muted">
        {title}
        {hint && (
          <span title={hint} className="text-faint">
            <Info size={12} />
          </span>
        )}
      </h4>
      {children}
    </div>
  );
}

function Track({ t, onOpen, sponsorName }: { t: SponsorIntel["tracks"][number]; onOpen: (id: string) => void; sponsorName: string }) {
  const [expanded, setExpanded] = useState(false);
  const continuity = /continuity|\[cont\]|existing project/i.test(t.name + " " + (t.description ?? ""));
  return (
    <article className="rounded-lg border border-line bg-surface">
      <button onClick={() => setExpanded((x) => !x)} aria-expanded={expanded} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold">
              {t.emoji ? `${t.emoji} ` : ""}
              {t.name}
            </span>
            {continuity && <span className="rounded bg-accent-soft px-1.5 text-[11.5px] text-accent">Continuity track</span>}
          </div>
          <div className="tnum mt-0.5 text-[12.5px] text-muted">
            {money(t.amount)}
            {t.items.length > 0 && (
              <>
                {" · "}
                {t.items.map((i) => `${i.name === t.name ? "winner" : i.name}${i.amount ? ` ${money(i.amount)}` : ""}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ")}
              </>
            )}
          </div>
        </div>
        <CaretDown size={14} className={`mt-1 shrink-0 text-faint transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="space-y-3 border-t border-line px-4 py-3 text-[12.5px] text-ink-2">
          {t.description && (
            <div>
              <h5 className="mb-1 font-semibold text-ink">What they want</h5>
              <div className="max-w-[80ch] whitespace-pre-line">{t.description}</div>
            </div>
          )}
          {t.qualifications && (
            <div>
              <h5 className="mb-1 font-semibold text-ink">Qualification requirements</h5>
              <Lines text={t.qualifications} />
            </div>
          )}
          {t.links.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {t.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                  {l.name} <ArrowSquareOut size={11} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="border-t border-line px-4 py-2.5">
        <h5 className="text-[12px] font-medium text-muted">
          Related historical projects <span className="font-normal text-faint">· theme match on {t.keywords.slice(0, 4).join(", ") || "—"}; none of these won this Mumbai track</span>
        </h5>
        {t.related.length === 0 ? (
          <p className="mt-1 text-[12.5px] text-faint">No verified project in the dataset touches this theme yet; this may be open ground.</p>
        ) : (
          <ul className="mt-1.5 space-y-1">
            {t.related.map(({ p, hits, wonSponsor }) => (
              <li key={p.uuid} className="flex min-w-0 items-baseline gap-2 text-[12.5px]">
                <button onClick={() => onOpen(p.uuid)} className="shrink-0 font-medium text-ink hover:underline">
                  {p.name}
                </button>
                <span className="min-w-0 flex-1 truncate text-muted" title={p.tagline ?? ""}>
                  {p.tagline}
                </span>
                <span className="shrink-0 text-[11.5px] text-faint">
                  {wonSponsor ? (
                    <span className="inline-flex items-center gap-1 text-ink-2">
                      <Trophy size={11} /> past {sponsorName} prize
                    </span>
                  ) : p.isFinalist ? (
                    "finalist"
                  ) : (
                    "other allowlisted winner"
                  )}
                  {" · "}
                  {p.eventName.replace(/^ETHGlobal /, "")}
                </span>
                <span className="sr-only">matched {hits.join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
