import "server-only";
import { getCurrentTracks, getProjects } from "./db";
import { REMIXES, SOURCES, type Remix } from "./remixes";
import { loadTexts, themeStats, type ResolvedTrack, type ThemeStats } from "./top15-data";
import type { SponsorId } from "./sponsors";
import type { ProjectSummary } from "./types";

export interface ResolvedRemix extends Omit<Remix, "stack" | "precedents" | "check"> {
  tracks: ResolvedTrack[];
  ceiling: number;
  sponsors: SponsorId[];
  precedents: { p: ProjectSummary; note: string }[];
  check: ThemeStats;
}

export function getRemixes(): { remixes: ResolvedRemix[]; sources: typeof SOURCES } {
  const tracks = new Map(getCurrentTracks().map((t) => [t.uuid, t]));
  const projects = new Map(getProjects().map((p) => [p.uuid, p]));
  const texts = loadTexts();
  const remixes = REMIXES.map((r) => {
    const rt = r.stack
      .map(({ track, role }) => {
        const t = tracks.get(track);
        if (!t) return null;
        const amounts = t.items.map((x) => x.amount ?? 0);
        return {
          uuid: t.uuid,
          sponsorId: t.sponsorId,
          name: t.name,
          emoji: t.emoji,
          total: t.amount,
          top: amounts.length ? Math.max(...amounts) : t.amount,
          winners: t.items.reduce((a, x) => a + (x.quantity ?? 1), 0),
          role,
        } satisfies ResolvedTrack;
      })
      .filter(Boolean) as ResolvedTrack[];
    return {
      ...r,
      tracks: rt,
      ceiling: rt.reduce((a, t) => a + (t.top ?? 0), 0),
      sponsors: [...new Set(rt.map((t) => t.sponsorId))],
      precedents: r.precedents.map((x) => ({ p: projects.get(x.uuid)!, note: x.note })).filter((x) => x.p),
      check: themeStats(r.check.label, r.check.rx, texts),
    };
  });
  return { remixes, sources: SOURCES };
}
