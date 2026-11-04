import { getCoverage, getEvents, getMeta, getMumbaiEvent, getProject, getProjects } from "@/lib/db";
import { analyse } from "@/lib/analysis";
import { getSponsorIntel } from "@/lib/intel";

// Static snapshot of the verified dataset for the shareable, serverless build (artifact/).
export async function GET() {
  const projects = getProjects().map((s) => {
    const p = getProject(s.uuid)!;
    return { ...p, analysis: analyse(p) };
  });
  const intel = getSponsorIntel().map((s) => ({
    ...s,
    tracks: s.tracks.map((t) => ({ ...t, related: t.related.map((r) => ({ uuid: r.p.uuid, hits: r.hits, wonSponsor: r.wonSponsor })) })),
    history: { ...s.history, winners: s.history.winners.map((w) => ({ uuid: w.p.uuid, tracks: w.tracks })) },
  }));
  const cov = getCoverage();
  return Response.json({
    generatedAt: new Date().toISOString(),
    meta: getMeta(),
    mumbai: getMumbaiEvent() ?? null,
    events: getEvents(),
    coverage: cov ? { events: cov.events, bySponsor: cov.bySponsor } : null,
    projects,
    intel,
  });
}
