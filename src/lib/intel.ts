import "server-only";
import { db, getCurrentTracks, getProjects, type CurrentTrack } from "./db";
import { SPONSORS, type SponsorId } from "./sponsors";
import type { ProjectSummary } from "./types";
import { NOTES } from "./intel-notes";

/**
 * Theme keywords per CURRENT Mumbai track (matched against the track name).
 * Used only to surface historical projects whose own text touches the same
 * theme. A match never implies the project won the current track.
 */
const TRACK_THEMES: { sponsor: SponsorId; match: RegExp; keywords: string[] }[] = [
  { sponsor: "world", match: /agent pass/i, keywords: ["agent pass", "agentkit", "agent kit", "human-backed", "world id", "human approval", "proof of human"] },
  { sponsor: "world", match: /idkit/i, keywords: ["idkit", "world id", "proof of human", "passport", "selfie", "sybil", "unique human"] },
  { sponsor: "1inch", match: /aqua/i, keywords: ["aqua", "swapvm", "1inch", "amm", "shared liquidity", "liquidity strategy"] },
  { sponsor: "0g", match: /0g pc/i, keywords: ["0g compute", "0g private computer", "inference", "image generation", "video", "voice", "sealed inference"] },
  { sponsor: "0g", match: /physical ai/i, keywords: ["robot", "drone", "hardware", "wearable", "simulation", "ros", "embodied"] },
  { sponsor: "0g", match: /keep building/i, keywords: ["0g storage", "0g compute", "0g chain", "inft"] },
  { sponsor: "0g", match: /pay for themselves/i, keywords: ["autonomous agent", "pays for", "self-sustaining", "agent wallet", "revenue", "inference", "agent economy"] },
  { sponsor: "uniswap-foundation", match: /uniswap/i, keywords: ["uniswap", "v4 hook", "hooks", "uniswap api", "cca", "liquidity", "amm"] },
  { sponsor: "arc", match: /defi|onchain finance/i, keywords: ["usdc", "eurc", "lending", "credit", "neobank", "rwa", "trading", "collateral"] },
  { sponsor: "arc", match: /discovery api|consumer agent/i, keywords: ["nanopayment", "marketplace", "agent", "x402", "pay-per", "mobile"] },
  { sponsor: "arc", match: /stablecoin logic/i, keywords: ["escrow", "payroll", "vesting", "treasury", "split", "conditional", "settlement"] },
  { sponsor: "arc", match: /bridge kit/i, keywords: ["cctp", "bridge", "crosschain", "cross-chain", "gateway"] },
  { sponsor: "arc", match: /continuity/i, keywords: ["arc", "usdc", "circle"] },
  { sponsor: "hedera", match: /x402/i, keywords: ["x402", "pay-per", "micropayment", "agent", "hcs-14", "erc-8004", "facilitator"] },
  { sponsor: "hedera", match: /tokenize/i, keywords: ["tokeniz", "rwa", "bond", "stablecoin", "erc-3643", "asset tokenization", "invoice"] },
  { sponsor: "hedera", match: /no solidity/i, keywords: ["hts", "hcs", "hedera sdk", "no solidity", "native service", "mirror node"] },
  { sponsor: "hedera", match: /continuity/i, keywords: ["hedera", "hts", "hcs"] },
  { sponsor: "arkiv", match: /mirror/i, keywords: ["mirror", "registry", "dataset", "indexer", "public data", "token list"] },
  { sponsor: "arkiv", match: /build on arkiv/i, keywords: ["arkiv", "expir", "ephemeral", "database", "queryable"] },
  { sponsor: "arkiv", match: /node tooling/i, keywords: ["node operator", "dashboard", "monitoring", "latency", "metrics"] },
  { sponsor: "arkiv", match: /swarm/i, keywords: ["swarm", "bee node", "decentralized storage"] },
  { sponsor: "whitechain", match: /operate/i, keywords: ["checkout", "merchant", "invoice", "subscription", "refund", "payment link", "usdt"] },
  { sponsor: "whitechain", match: /tokenize/i, keywords: ["invoice financing", "bond", "rwa", "allowlist", "coupon", "trade finance", "delivery versus payment"] },
  { sponsor: "whitechain", match: /scale/i, keywords: ["gasless", "paymaster", "relayer", "eip-3009", "permit", "x402", "embedded wallet"] },
  { sponsor: "whitechain", match: /continuity/i, keywords: ["stablecoin", "usdt", "payments"] },
  { sponsor: "ethereum-foundation", match: /anon-rpc/i, keywords: ["rpc", "anonym", "private reads", "light client", "metadata", "tor", "oblivious"] },
  { sponsor: "ethereum-foundation", match: /mempool/i, keywords: ["mempool", "account abstraction", "eip-8141", "paymaster", "post-quantum", "bundler", "native aa"] },
  { sponsor: "ethereum-foundation", match: /crops/i, keywords: ["censorship", "open source", "privacy", "social recovery", "self-custod", "ipfs", "no server"] },
  { sponsor: "ens", match: /ensv2|ens/i, keywords: ["ensv2", "subname", "resolver", "ens", "namespace", "text record", "agent identity"] },
  { sponsor: "definitive", match: /social|creative/i, keywords: ["copy trad", "social trading", "leaderboard", "signal", "dca", "limit order", "twap", "trading agent"] },
  { sponsor: "chainlink", match: /cre/i, keywords: ["chainlink cre", "cre workflow", "chainlink runtime", "workflow", "oracle", "off-chain data"] },
  { sponsor: "chainlink", match: /ccip/i, keywords: ["ccip", "cross-chain", "crosschain", "bridge", "multichain"] },
];

export interface RelatedProject {
  p: ProjectSummary;
  hits: string[];
  wonSponsor: boolean;
}

export interface SponsorIntel {
  id: SponsorId;
  name: string;
  about: string | null;
  total: number | null;
  tracks: (CurrentTrack & { related: RelatedProject[]; keywords: string[] })[];
  history: {
    prizes: number;
    projects: number;
    finalists: number;
    events: { slug: string; name: string; n: number }[];
    topTracks: { track: string; event: string; n: number }[];
    firstPlaces: number;
    winners: { p: ProjectSummary; tracks: string[] }[];
    techLift: { tech: string; n: number; share: number; lift: number }[];
    coSponsors: { id: SponsorId; n: number }[];
    previousTracks: { event: string; name: string; amount: number | null }[];
  };
  notes: (typeof NOTES)[SponsorId] | undefined;
}

export function getSponsorIntel(): SponsorIntel[] {
  const d = db();
  const all = getProjects();
  const tracks = getCurrentTracks();
  const texts = new Map<string, string>();
  if (d) {
    for (const r of d.prepare("SELECT uuid, name, tagline, description, how_its_made FROM projects WHERE included=1").all() as Record<string, unknown>[]) {
      texts.set(String(r.uuid), [r.name, r.tagline, r.description, r.how_its_made].filter(Boolean).join("\n").toLowerCase());
    }
  }
  const techCountAll = new Map<string, number>();
  all.forEach((p) => p.techs.forEach((t) => techCountAll.set(t, (techCountAll.get(t) ?? 0) + 1)));

  const prevTracks = d
    ? (d.prepare("SELECT ep.sponsor_id, ep.name, ep.amount, e.name AS event, e.start_time FROM event_prizes ep JOIN events e ON e.slug=ep.event_slug WHERE ep.event_slug != 'mumbai' ORDER BY e.start_time DESC").all() as Record<string, unknown>[])
    : [];

  return SPONSORS.map((s) => {
    const winners = all.filter((p) => p.awards.some((a) => a.kind === "sponsor" && a.sponsorId === s.id));
    const myAwards = winners.flatMap((p) => p.awards.filter((a) => a.kind === "sponsor" && a.sponsorId === s.id).map((a) => ({ a, p })));
    const evMap = new Map<string, { slug: string; name: string; n: number }>();
    winners.forEach((p) => {
      const e = evMap.get(p.event) ?? { slug: p.event, name: p.eventName, n: 0 };
      e.n++;
      evMap.set(p.event, e);
    });
    const trMap = new Map<string, { track: string; event: string; n: number }>();
    myAwards.forEach(({ a, p }) => {
      const k = `${p.event}::${a.track}`;
      const t = trMap.get(k) ?? { track: a.track ?? "(unnamed)", event: p.eventName, n: 0 };
      t.n++;
      trMap.set(k, t);
    });
    const techs = new Map<string, number>();
    winners.forEach((p) => p.techs.forEach((t) => techs.set(t, (techs.get(t) ?? 0) + 1)));
    const techLift = [...techs.entries()]
      .filter(([, n]) => n >= Math.max(2, Math.ceil(winners.length * 0.12)))
      .map(([tech, n]) => ({ tech, n, share: n / winners.length, lift: n / winners.length / ((techCountAll.get(tech) ?? 1) / all.length) }))
      .sort((a, b) => b.lift * Math.sqrt(b.n) - a.lift * Math.sqrt(a.n))
      .slice(0, 8);
    const co = new Map<SponsorId, number>();
    winners.forEach((p) => new Set(p.awards.filter((a) => a.kind === "sponsor" && a.sponsorId !== s.id).map((a) => a.sponsorId!)).forEach((id) => co.set(id, (co.get(id) ?? 0) + 1)));

    const myTracks = tracks.filter((t) => t.sponsorId === s.id);
    const withRelated = myTracks.map((t) => {
      const theme = TRACK_THEMES.find((x) => x.sponsor === s.id && x.match.test(t.name));
      const keywords = theme?.keywords ?? [];
      const related: RelatedProject[] = [];
      if (keywords.length) {
        // word-start boundary, so "tokeniz" matches "tokenization" but "ens" never matches "tokens"
        const rx = keywords.map((k) => new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${k.length <= 4 ? "(?![a-z0-9])" : ""}`));
        for (const p of all) {
          const txt = texts.get(p.uuid) ?? "";
          const hits = keywords.filter((_, i) => rx[i].test(txt));
          const wonSponsor = p.awards.some((a) => a.sponsorId === s.id);
          if (hits.length >= 2 || (wonSponsor && hits.includes(keywords[0]))) related.push({ p, hits, wonSponsor });
        }
        related.sort(
          (a, b) =>
            Number(b.wonSponsor) - Number(a.wonSponsor) ||
            b.hits.length - a.hits.length ||
            Number(b.p.isFinalist) - Number(a.p.isFinalist) ||
            (b.p.eventStart ?? "").localeCompare(a.p.eventStart ?? ""),
        );
      }
      return { ...t, keywords, related: related.slice(0, 6) };
    });

    return {
      id: s.id,
      name: s.name,
      about: myTracks[0]?.sponsorAbout ?? null,
      total: myTracks[0]?.sponsorTotal ?? null,
      tracks: withRelated,
      history: {
        prizes: myAwards.length,
        projects: winners.length,
        finalists: winners.filter((p) => p.isFinalist).length,
        events: [...evMap.values()],
        topTracks: [...trMap.values()].sort((a, b) => b.n - a.n).slice(0, 8),
        firstPlaces: myAwards.filter(({ a }) => a.rank === 1).length,
        winners: winners
          .sort((a, b) => Number(b.isFinalist) - Number(a.isFinalist) || (b.eventStart ?? "").localeCompare(a.eventStart ?? ""))
          .slice(0, 10)
          .map((p) => ({ p, tracks: p.awards.filter((a) => a.sponsorId === s.id).map((a) => `${a.track ?? ""}${a.placement ? ` · ${a.placement}` : ""}`) })),
        techLift,
        coSponsors: [...co.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ id, n })),
        previousTracks: prevTracks.filter((r) => r.sponsor_id === s.id).slice(0, 14).map((r) => ({ event: String(r.event), name: String(r.name), amount: r.amount == null ? null : Number(r.amount) })),
      },
      notes: NOTES[s.id],
    };
  });
}
