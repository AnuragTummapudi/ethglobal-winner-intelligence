"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowSquareOut,
  BookmarkSimple,
  Check,
  Copy,
  GithubLogo,
  Globe,
  Lightbulb,
  Scales,
  SealCheck,
  Trophy,
  VideoCamera,
  X,
} from "@phosphor-icons/react";
import { SPONSOR_BY_ID } from "@/lib/sponsors";
import type { ProjectDetail } from "@/lib/types";
import { useShortlist } from "@/lib/shortlist";
import { Swatch } from "./Badges";

type Payload = { project: ProjectDetail; analysis: string[] };

export function citation(p: ProjectDetail) {
  const wins = p.awards
    .filter((a) => a.kind === "sponsor")
    .map((a) => `${SPONSOR_BY_ID[a.sponsorId!].name} — ${a.track}${a.placement ? ` (${a.placement})` : ""}`);
  return [
    `${p.name} — ${p.tagline ?? ""}`.trim(),
    `${p.eventName}${p.isFinalist ? " · ETHGlobal finalist" : ""}`,
    ...wins.map((w) => `Prize: ${w}`),
    p.repo ? `Code: ${p.repo}` : null,
    p.demo ? `Demo: ${p.demo}` : null,
    `Source: ${p.url}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function Paragraphs({ text, className = "" }: { text: string | null; className?: string }) {
  if (!text) return <p className="text-faint">Not published on the project page.</p>;
  return (
    <div className={`prose-dossier ${className}`}>
      {text
        .split(/\n{2,}|\n(?=\S)/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t, i) => (
          <p key={i}>{t}</p>
        ))}
    </div>
  );
}

export function ProjectDrawer({ uuid, onClose }: { uuid: string; onClose: () => void }) {
  const [data, setData] = useState<Payload | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { has, toggle, inCompare, toggleCompare, compare } = useShortlist();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(`/api/projects/${uuid}`, { signal: ctl.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? `HTTP ${r.status}`);
        setData(d);
      })
      .catch((e) => e.name !== "AbortError" && setErr(String(e.message ?? e)));
    return () => ctl.abort();
  }, [uuid]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const p = data?.project;

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={p ? p.name : "Project details"}>
      <button className="absolute inset-0 bg-black/20 dark:bg-black/40" aria-label="Close details" onClick={onClose} tabIndex={-1} />
      <div
        ref={panel}
        tabIndex={-1}
        className="drawer-in absolute inset-y-0 right-0 flex w-full max-w-[720px] flex-col border-l border-line bg-surface shadow-[var(--shadow-pop)] outline-none"
      >
        <div className="flex items-center gap-1 border-b border-line px-4 py-2">
          <span className="truncate text-[12.5px] text-faint">{p ? p.eventName : "Loading…"}</span>
          <div className="ml-auto flex items-center gap-0.5">
            {p && (
              <>
                <IconBtn onClick={() => toggle(p.uuid)} label={has(p.uuid) ? "Remove from shortlist" : "Add to shortlist"} active={has(p.uuid)}>
                  <BookmarkSimple size={16} weight={has(p.uuid) ? "fill" : "regular"} />
                </IconBtn>
                <IconBtn
                  onClick={() => toggleCompare(p.uuid)}
                  label={inCompare(p.uuid) ? "Remove from compare" : compare.length >= 3 ? "Add to compare (replaces oldest)" : "Add to compare"}
                  active={inCompare(p.uuid)}
                >
                  <Scales size={16} weight={inCompare(p.uuid) ? "fill" : "regular"} />
                </IconBtn>
                <IconBtn
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(citation(p));
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1400);
                    } catch {}
                  }}
                  label={copied ? "Copied summary and citation" : "Copy summary and citation"}
                >
                  {copied ? <Check size={16} className="text-ok" /> : <Copy size={16} />}
                </IconBtn>
                <a href={p.url} target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink" title="Open official ETHGlobal page" aria-label="Open official ETHGlobal page">
                  <ArrowSquareOut size={16} />
                </a>
              </>
            )}
            <IconBtn onClick={onClose} label="Close (Esc)">
              <X size={16} />
            </IconBtn>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin">
          {err && <div className="m-6 rounded-md border border-line bg-surface-2 p-4 text-[13px] text-danger">Could not load this project: {err}</div>}
          {!p && !err && <DrawerSkeleton />}
          {p && (
            <article className="px-6 pb-12 pt-5">
              <header>
                <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.02em]">{p.name}</h2>
                {p.tagline && <p className="mt-1.5 font-serif text-[17px] leading-snug text-ink-2">{p.tagline}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <LinkBtn href={p.repo} icon={<GithubLogo size={15} />} label="Source code" />
                  <LinkBtn href={p.demo} icon={<Globe size={15} />} label="Live demo" />
                  <LinkBtn href={p.video} icon={<VideoCamera size={15} />} label="Demo video" />
                </div>
              </header>

              {/* Award ledger */}
              <section className="mt-6 overflow-hidden rounded-lg border border-line">
                <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-2">
                  <h3 className="text-[12.5px] font-semibold">Award history</h3>
                  <span className="flex items-center gap-1 text-[11.5px] text-muted" title="Parsed from the official ETHGlobal project page">
                    <SealCheck size={13} weight="fill" className={p.verification === "official-record" ? "text-ok" : "text-warn"} />
                    {p.verification === "official-record" ? "Official ETHGlobal record" : p.verification}
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {p.awards.map((a, i) =>
                    a.kind === "finalist" ? (
                      <li key={i} className="flex items-center gap-3 bg-gold-soft px-4 py-2.5">
                        <Trophy size={16} weight="fill" className="text-gold" />
                        <span className="flex-1 font-medium text-gold">{a.track ?? `${p.eventName} Finalist`}</span>
                        <span className="text-[12px] text-gold">Event-wide distinction</span>
                      </li>
                    ) : (
                      <li key={i} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 px-4 py-2.5">
                        <span className="pt-1.5">
                          <Swatch id={a.sponsorId!} size={9} />
                        </span>
                        <div className="min-w-0">
                          <div className="font-medium">{SPONSOR_BY_ID[a.sponsorId!].name}</div>
                          <div className="text-[12.5px] text-muted">{a.track ?? "Track not stated"}</div>
                        </div>
                        <div className="text-right">
                          <div className="tnum text-[12.5px] font-medium">{a.placement ?? (a.pool ? "Pool prize" : "Winner")}</div>
                          {a.amount != null && (
                            <div className="tnum text-[11.5px] text-faint" title="Value listed for this prize tier on the event's official prize page">
                              listed ${a.amount.toLocaleString()}
                            </div>
                          )}
                        </div>
                      </li>
                    ),
                  )}
                </ul>
                {!p.awards.some((a) => a.kind === "sponsor") && (
                  <p className="border-t border-line px-4 py-2 text-[12.5px] text-faint">No prize from the 12 Mumbai sponsors. Other sponsors’ prizes are intentionally not shown.</p>
                )}
              </section>

              {data!.analysis.length > 0 && (
                <section className="mt-6 rounded-lg border border-dashed border-line-strong px-4 py-3">
                  <h3 className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                    <Lightbulb size={14} /> Why this is interesting
                    <span className="font-normal text-faint">· analysis generated from the sourced fields, not an official statement</span>
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-ink-2">
                    {data!.analysis.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="mt-8">
                <h3 className="text-[12.5px] font-semibold text-muted">Problem and solution, in the team’s words</h3>
                <Paragraphs text={p.description} className="mt-2 font-serif text-[16px] leading-[1.6] text-ink" />
              </section>

              <section className="mt-8">
                <h3 className="text-[12.5px] font-semibold text-muted">How it’s made: architecture and implementation</h3>
                <Paragraphs text={p.howItsMade} className="mt-2 font-serif text-[16px] leading-[1.6] text-ink" />
              </section>

              {p.autoSummary && (
                <section className="mt-8">
                  <h3 className="text-[12.5px] font-semibold text-muted">ETHGlobal machine summary of the submission</h3>
                  <p className="mt-1.5 text-[13px] text-ink-2">{p.autoSummary}</p>
                </section>
              )}

              <section className="mt-8 grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-[12.5px] font-semibold text-muted">Technologies detected in the write-up</h3>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.techs.length ? (
                      p.techs.map((t) => (
                        <span key={t} className="rounded bg-surface-2 px-1.5 py-[2px] text-[12px] text-ink-2">
                          {t}
                        </span>
                      ))
                    ) : (
                      <span className="text-[12.5px] text-faint">None detected</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-faint">Keyword matches in the team’s own text, not official tags.</p>
                </div>
                <div>
                  <h3 className="text-[12.5px] font-semibold text-muted">Sponsor tech mentioned</h3>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.mentions.length ? (
                      p.mentions.map((m) => (
                        <span key={m} className="inline-flex items-center gap-1.5 rounded border border-line px-1.5 py-[1px] text-[12px] text-ink-2">
                          <Swatch id={m} /> {SPONSOR_BY_ID[m].name}
                          {p.awards.some((a) => a.sponsorId === m) ? <span className="text-ok">won</span> : <span className="text-faint">mention only</span>}
                        </span>
                      ))
                    ) : (
                      <span className="text-[12.5px] text-faint">None of the 12 sponsors mentioned</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-faint">Integration mentions never count as bounty wins.</p>
                </div>
              </section>

              <section className="mt-8 border-t border-line pt-4 text-[12px] text-muted">
                <h3 className="font-semibold text-ink-2">Provenance</h3>
                <dl className="mt-2 grid grid-cols-[120px_1fr] gap-x-3 gap-y-1">
                  <dt className="text-faint">Official page</dt>
                  <dd className="truncate">
                    <a className="text-accent hover:underline" href={p.url} target="_blank" rel="noreferrer">
                      {p.url}
                    </a>
                  </dd>
                  <dt className="text-faint">Fetched</dt>
                  <dd>{p.fetchedAt ? new Date(p.fetchedAt).toLocaleString() : "unknown"}</dd>
                  <dt className="text-faint">Parsed from</dt>
                  <dd>{p.parseSource === "flight" ? "Structured page data (server-rendered props)" : p.parseSource}</dd>
                  <dt className="text-faint">Parse issues</dt>
                  <dd>{p.parseErrors.length ? p.parseErrors.join("; ") : "None"}</dd>
                </dl>
              </section>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}

function IconBtn({ onClick, label, active, children }: { onClick: () => void; label: string; active?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className={`grid h-8 w-8 place-items-center rounded-md hover:bg-surface-2 ${active ? "text-accent" : "text-muted hover:text-ink"}`}>
      {children}
    </button>
  );
}

function LinkBtn({ href, icon, label }: { href: string | null; icon: React.ReactNode; label: string }) {
  if (!href)
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed border-line px-2.5 text-[12.5px] text-faint" title="Not published on the official page">
        {icon} No {label.toLowerCase()}
      </span>
    );
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[12.5px] font-medium text-ink hover:border-line-strong">
      {icon} {label}
    </a>
  );
}

function DrawerSkeleton() {
  return (
    <div className="animate-pulse space-y-3 px-6 py-6" aria-hidden>
      <div className="h-7 w-1/2 rounded bg-surface-2" />
      <div className="h-4 w-3/4 rounded bg-surface-2" />
      <div className="mt-6 h-28 rounded bg-surface-2" />
      <div className="h-4 w-full rounded bg-surface-2" />
      <div className="h-4 w-5/6 rounded bg-surface-2" />
    </div>
  );
}
