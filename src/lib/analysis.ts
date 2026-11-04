import { SPONSOR_BY_ID } from "./sponsors";
import type { ProjectDetail } from "./types";

/**
 * Rule-based "why this is interesting" note. It only restates sourced fields
 * (official awards, the team's own text, text-detected technologies) and is
 * always labelled as analysis in the UI. No LLM, no invented facts.
 */
export function analyse(p: ProjectDetail): string[] {
  const out: string[] = [];
  const wins = p.awards.filter((a) => a.kind === "sponsor");
  const sponsors = [...new Set(wins.map((a) => SPONSOR_BY_ID[a.sponsorId!]?.name).filter(Boolean))];
  const placed = wins.filter((a) => a.rank === 1);

  if (p.isFinalist && wins.length) {
    out.push(
      `Reached the ${p.eventName} finals and also won ${wins.length} allowlisted sponsor prize${wins.length > 1 ? "s" : ""} (${sponsors.join(", ")}), so it was judged strong both overall and on sponsor-specific criteria.`,
    );
  } else if (p.isFinalist) {
    out.push(`Selected as an ${p.eventName} finalist; no prize from the 12 Mumbai sponsors is recorded for it, so treat it as general-quality inspiration rather than a sponsor-track reference.`);
  } else if (sponsors.length > 1) {
    out.push(`Won prizes from ${sponsors.length} of the 12 Mumbai sponsors (${sponsors.join(", ")}), which shows one build can satisfy several sponsors' qualification rules at once.`);
  } else if (sponsors.length === 1) {
    out.push(`Won a ${sponsors[0]} prize at ${p.eventName}${wins[0].track ? ` in "${wins[0].track}"` : ""}${wins[0].placement ? ` (${wins[0].placement})` : ""}.`);
  }
  if (placed.length) {
    out.push(`Took 1st place in ${placed.map((a) => `${SPONSOR_BY_ID[a.sponsorId!]?.name}'s "${a.track}"`).join(" and ")}.`);
  }
  const notable = p.techs.filter((t) => !["TypeScript", "React", "Next.js", "Node.js", "Python", "Solidity"].includes(t));
  if (notable.length) {
    out.push(`The team's own write-up mentions ${notable.slice(0, 6).join(", ")}${notable.length > 6 ? ` and ${notable.length - 6} more` : ""}, which hints at the technical primitives the judges saw.`);
  }
  const extra = p.mentions.filter((m) => !wins.some((w) => w.sponsorId === m));
  if (extra.length) {
    out.push(`Its text also references ${extra.map((m) => SPONSOR_BY_ID[m]?.name).join(", ")} without a recorded prize from ${extra.length > 1 ? "them" : "it"}; an integration mention is not a win.`);
  }
  if (!p.repo) out.push("No public source-code link is published, so architecture details rest on the team's description alone.");
  return out.slice(0, 5);
}
