import { Trophy } from "@phosphor-icons/react/dist/ssr";
import { SPONSOR_BY_ID, type SponsorId } from "@/lib/sponsors";
import type { PublicAward } from "@/lib/types";

export function Swatch({ id, size = 8 }: { id: SponsorId; size?: number }) {
  const s = SPONSOR_BY_ID[id];
  return <span aria-hidden className="swatch inline-block shrink-0 rounded-[2px]" style={{ width: size, height: size, ["--h" as string]: s?.hue ?? 0 }} />;
}

export function FinalistBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-[5px] border border-gold-line bg-gold-soft px-1.5 py-[1px] text-[12px] font-medium text-gold"
      title="Official ETHGlobal finalist record"
    >
      <Trophy size={12} weight="fill" />
      {!compact && "Finalist"}
    </span>
  );
}

function placeShort(a: PublicAward) {
  if (a.rank) return `${a.rank}${["th", "st", "nd", "rd"][a.rank % 10 > 3 || [11, 12, 13].includes(a.rank % 100) ? 0 : a.rank % 10]}`;
  if (a.pool) return "pool";
  if (a.placement) return a.placement;
  return null;
}

export function AwardChip({ a, showTrack = false }: { a: PublicAward; showTrack?: boolean }) {
  if (a.kind !== "sponsor" || !a.sponsorId) return null;
  const s = SPONSOR_BY_ID[a.sponsorId];
  const place = placeShort(a);
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-[5px] border border-line bg-surface px-1.5 py-[1px] text-[12px] text-ink-2"
      title={`${s.name} — ${a.track ?? "track unknown"}${a.placement ? ` · ${a.placement}` : ""}`}
    >
      <Swatch id={a.sponsorId} />
      <span className="font-medium text-ink">{s.short}</span>
      {showTrack && a.track && <span className="truncate text-muted">{a.track}</span>}
      {place && <span className="tnum text-muted">{place}</span>}
    </span>
  );
}

export function SponsorName({ id }: { id: SponsorId }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Swatch id={id} />
      {SPONSOR_BY_ID[id].name}
    </span>
  );
}
