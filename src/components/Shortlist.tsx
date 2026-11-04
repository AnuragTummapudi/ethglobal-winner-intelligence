"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowSquareOut, BookmarkSimple, Check, Copy, GithubLogo, Globe, Scales, X } from "@phosphor-icons/react";
import { SPONSOR_BY_ID } from "@/lib/sponsors";
import type { ProjectDetail } from "@/lib/types";
import { useShortlist } from "@/lib/shortlist";
import { AwardChip, FinalistBadge } from "./Badges";
import { citation, Paragraphs, ProjectDrawer } from "./ProjectDrawer";

type Item = { project: ProjectDetail; analysis: string[] };

export function Shortlist() {
  const { ids, toggle, compare, toggleCompare, clearCompare, inCompare } = useShortlist();
  const [items, setItems] = useState<Record<string, Item>>({});
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const want = useMemo(() => [...new Set([...ids, ...compare])], [ids, compare]);
  const key = want.join(",");
  useEffect(() => {
    const missing = want.filter((id) => !items[id] && !failed.has(id));
    if (!missing.length) return;
    fetch(`/api/projects/batch?ids=${missing.join(",")}`)
      .then((r) => r.json())
      .then((d: { projects: Item[] }) => {
        setItems((cur) => ({ ...cur, ...Object.fromEntries(d.projects.map((x) => [x.project.uuid, x])) }));
        const got = new Set(d.projects.map((x) => x.project.uuid));
        setFailed((cur) => new Set([...cur, ...missing.filter((id) => !got.has(id))]));
      })
      .catch(() => setFailed((cur) => new Set([...cur, ...missing])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = want.some((id) => !items[id] && !failed.has(id));
  const list = ids.map((id) => items[id]).filter(Boolean);
  const cmp = compare.map((id) => items[id]).filter(Boolean);

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(list.map((x) => citation(x.project)).join("\n\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {}
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="text-[19px] font-semibold tracking-[-0.015em]">Shortlist</h1>
          <p className="text-[12.5px] text-muted">Saved in this browser only. Add up to three projects to compare side by side.</p>
        </div>
        {list.length > 0 && (
          <button onClick={copyAll} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[13px] hover:border-line-strong">
            {copied ? <Check size={15} className="text-ok" /> : <Copy size={15} />} {copied ? "Copied" : "Copy all citations"}
          </button>
        )}
      </div>

      {/* compare */}
      <section className="mt-6">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Scales size={15} /> Compare
          </h2>
          <span className="tnum text-[12px] text-faint">{compare.length}/3</span>
          {compare.length > 0 && (
            <button onClick={clearCompare} className="ml-auto text-[12px] text-accent hover:underline">
              Clear compare
            </button>
          )}
        </div>
        {cmp.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
            Choose “Compare” on a saved project below, or the scales icon in any project drawer.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-line scroll-thin">
            <table className="w-full min-w-[720px] table-fixed border-collapse text-left text-[13px]">
              <tbody className="[&>tr]:border-b [&>tr]:border-line [&>tr:last-child]:border-0">
                <Row label="Project">
                  {cmp.map(({ project: p }) => (
                    <div key={p.uuid}>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setOpen(p.uuid)} className="truncate font-semibold hover:underline">
                          {p.name}
                        </button>
                        <button onClick={() => toggleCompare(p.uuid)} className="ml-auto rounded p-0.5 text-faint hover:text-ink" aria-label={`Remove ${p.name} from compare`}>
                          <X size={13} />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-muted">{p.tagline}</p>
                    </div>
                  ))}
                </Row>
                <Row label="Event">{cmp.map(({ project: p }) => <span key={p.uuid}>{p.eventName}</span>)}</Row>
                <Row label="Awards">
                  {cmp.map(({ project: p }) => (
                    <div key={p.uuid} className="space-y-1">
                      {p.isFinalist && <FinalistBadge />}
                      {p.awards
                        .filter((a) => a.kind === "sponsor")
                        .map((a, i) => (
                          <div key={i} className="flex min-w-0 items-center gap-1.5">
                            <AwardChip a={a} />
                            <span className="truncate text-[12px] text-muted">{a.track}</span>
                          </div>
                        ))}
                    </div>
                  ))}
                </Row>
                <Row label="Detected tech">
                  {cmp.map(({ project: p }) => (
                    <div key={p.uuid} className="flex flex-wrap gap-1">
                      {p.techs.map((t) => (
                        <span key={t} className={`rounded px-1.5 py-[1px] text-[11.5px] ${cmp.every((c) => c.project.techs.includes(t)) && cmp.length > 1 ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted"}`}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ))}
                </Row>
                <Row label="Problem and solution">
                  {cmp.map(({ project: p }) => (
                    <div key={p.uuid} className="max-h-[260px] overflow-y-auto pr-1 font-serif text-[14px] leading-[1.55] scroll-thin">
                      <Paragraphs text={p.description} />
                    </div>
                  ))}
                </Row>
                <Row label="How it’s made">
                  {cmp.map(({ project: p }) => (
                    <div key={p.uuid} className="max-h-[260px] overflow-y-auto pr-1 font-serif text-[14px] leading-[1.55] scroll-thin">
                      <Paragraphs text={p.howItsMade} />
                    </div>
                  ))}
                </Row>
                <Row label="Links">
                  {cmp.map(({ project: p }) => (
                    <div key={p.uuid} className="flex flex-wrap gap-2 text-[12.5px]">
                      {p.repo && <ExtLink href={p.repo} icon={<GithubLogo size={14} />} label="Code" />}
                      {p.demo && <ExtLink href={p.demo} icon={<Globe size={14} />} label="Demo" />}
                      <ExtLink href={p.url} icon={<ArrowSquareOut size={14} />} label="Official page" />
                    </div>
                  ))}
                </Row>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* saved */}
      <section className="mt-8">
        <h2 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
          <BookmarkSimple size={15} /> Saved projects <span className="tnum font-normal text-faint">{ids.length}</span>
        </h2>
        {ids.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
            Nothing saved yet. Use the bookmark icon on any row in{" "}
            <Link href="/" className="text-accent hover:underline">
              Explore
            </Link>
            .
          </p>
        ) : loading && list.length === 0 ? (
          <p className="text-muted">Loading saved projects…</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {list.map(({ project: p }) => (
              <li key={p.uuid} className="flex flex-wrap items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setOpen(p.uuid)} className="font-semibold hover:underline">
                      {p.name}
                    </button>
                    {p.isFinalist && <FinalistBadge />}
                    <span className="text-[12px] text-faint">{p.eventName}</span>
                  </div>
                  <p className="text-[12.5px] text-muted">{p.tagline}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {p.awards
                      .filter((a) => a.kind === "sponsor")
                      .map((a, i) => (
                        <span key={i} title={`${SPONSOR_BY_ID[a.sponsorId!].name}: ${a.track}`}>
                          <AwardChip a={a} />
                        </span>
                      ))}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleCompare(p.uuid)}
                    aria-pressed={inCompare(p.uuid)}
                    className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[12px] ${inCompare(p.uuid) ? "border-accent text-accent" : "border-line text-ink-2 hover:border-line-strong"}`}
                  >
                    <Scales size={13} /> {inCompare(p.uuid) ? "Comparing" : "Compare"}
                  </button>
                  <button onClick={() => toggle(p.uuid)} className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px] text-muted hover:bg-surface-2 hover:text-ink">
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {ids.length > list.length && !loading && (
          <p className="mt-2 text-[12px] text-faint">{ids.length - list.length} saved project(s) are no longer in the verified dataset.</p>
        )}
      </section>
      {open && <ProjectDrawer key={open} uuid={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode[] }) {
  return (
    <tr className="align-top">
      <th className="w-[130px] bg-surface-2 px-3 py-2.5 text-[12px] font-medium text-muted">{label}</th>
      {children.map((c, i) => (
        <td key={i} className="border-l border-line bg-surface px-3 py-2.5">
          {c}
        </td>
      ))}
    </tr>
  );
}

function ExtLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
      {icon} {label}
    </a>
  );
}
