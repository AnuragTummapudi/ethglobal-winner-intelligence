import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilters, DEFAULT_FILTERS, filtersFromParams, filtersToParams, trackKey, type Filters } from "../src/lib/filter.ts";
import type { ProjectSummary, PublicAward } from "../src/lib/types.ts";

const fin: PublicAward = { kind: "finalist", sponsorId: null, track: "ETHGlobal Cannes 2026 Finalist", placement: null, rank: null, amount: null, pool: false, evidence: "" };
const win = (sponsorId: PublicAward["sponsorId"], track: string, rank: number | null = null): PublicAward => ({
  kind: "sponsor", sponsorId, track, placement: rank ? `${rank}st place` : null, rank, amount: null, pool: false, evidence: "",
});
const mk = (o: Partial<ProjectSummary> & { uuid: string }): ProjectSummary => ({
  slug: o.uuid, name: o.uuid, tagline: null, event: "cannes2026", eventName: "ETHGlobal Cannes 2026", year: 2026, eventStart: "2026-04-03",
  isFinalist: false, awards: [], techs: [], mentions: [], repo: null, demo: null, hasVideo: false, url: "", verification: "official-record", ...o,
});

const data: ProjectSummary[] = [
  mk({ uuid: "both", name: "Dive", isFinalist: true, awards: [fin, win("world", "Best use of Minikit 2.0", 1), win("hedera", "AI & Agentic Payments"), win("0g", "OpenClaw", 2)], repo: "x" }),
  mk({ uuid: "finonly", name: "Finalist Only", isFinalist: true, awards: [fin], mentions: ["chainlink"] }),
  mk({ uuid: "winonly", name: "Onda", awards: [win("arc", "Advanced Stablecoin Logic", 1)], demo: "d" }),
  mk({ uuid: "old", name: "Old", year: 2025, event: "cannes", eventStart: "2025-07-04", awards: [win("world", "World ID")] }),
];
const f = (o: Partial<Filters>) => ({ ...DEFAULT_FILTERS, ...o });
const ids = (o: Partial<Filters>) => applyFilters(data, f(o), null).map((p) => p.uuid);

test("default view is 2026, finalists + winners", () => {
  assert.deepEqual(new Set(ids({})), new Set(["both", "finonly", "winonly"]));
});
test("status tabs", () => {
  assert.deepEqual(new Set(ids({ status: "finalists" })), new Set(["both", "finonly"]));
  assert.deepEqual(new Set(ids({ status: "winners" })), new Set(["both", "winonly"]));
  assert.deepEqual(ids({ status: "both" }), ["both"]);
});
test("sponsor filter matches prize wins only, not mentions", () => {
  assert.deepEqual(ids({ sponsors: ["chainlink"] }), []);
  assert.deepEqual(ids({ sponsors: ["chainlink"], finalistMentions: true }), ["finonly"]);
  assert.deepEqual(new Set(ids({ sponsors: ["world", "arc"] })), new Set(["both", "winonly"]));
});
test("year and event filters", () => {
  assert.deepEqual(ids({ year: 2025 }), ["old"]);
  assert.equal(ids({ year: "all" }).length, 4);
  assert.deepEqual(ids({ year: "all", events: ["cannes"] }), ["old"]);
});
test("exact track filter", () => {
  assert.deepEqual(ids({ tracks: [trackKey("arc", "Advanced Stablecoin Logic")] }), ["winonly"]);
  assert.deepEqual(ids({ tracks: [trackKey("arc", "Advanced Stablecoin")] }), []);
});
test("links filters", () => {
  assert.deepEqual(ids({ hasCode: true }), ["both"]);
  assert.deepEqual(ids({ hasDemo: true }), ["winonly"]);
});
test("sorts", () => {
  assert.equal(applyFilters(data, f({ sort: "wins" }), null)[0].uuid, "both");
  assert.equal(applyFilters(data, f({ sort: "finalists" }), null).at(-1)!.uuid, "winonly");
  const rel = applyFilters(data, f({ q: "onda", sort: "relevance" }), null);
  assert.deepEqual(rel.map((p) => p.uuid), ["winonly"]);
});
test("full-text hits from server are included", () => {
  const fts = new Map([["finonly", -3]]);
  assert.deepEqual(applyFilters(data, f({ q: "zk proof" }), fts).map((p) => p.uuid), ["finonly"]);
});
test("URL round trip", () => {
  const x = f({ q: "agents", year: "all", sponsors: ["ens", "0g"], status: "both", tracks: [trackKey("ens", "Best Use of ENSv2")], hasCode: true });
  assert.deepEqual(filtersFromParams(new URLSearchParams(filtersToParams(x))), x);
});
