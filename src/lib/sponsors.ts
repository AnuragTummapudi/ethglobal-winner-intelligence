// The strict 12-sponsor allowlist (client + server safe).
// Matching is done in the ingest pipeline by ETHGlobal organization UUID; see ingest/sponsors.py.

export type SponsorId =
  | "world"
  | "1inch"
  | "0g"
  | "uniswap-foundation"
  | "arc"
  | "hedera"
  | "arkiv"
  | "whitechain"
  | "ethereum-foundation"
  | "ens"
  | "definitive"
  | "chainlink";

export interface Sponsor {
  id: SponsorId;
  name: string;
  short: string;
  orgUuid: string;
  hue: number; // used for the small identity swatch only
}

export const SPONSORS: Sponsor[] = [
  { id: "world", name: "World", short: "World", orgUuid: "3zpxc", hue: 250 },
  { id: "1inch", name: "1inch", short: "1inch", orgUuid: "if0ri", hue: 220 },
  { id: "0g", name: "0G", short: "0G", orgUuid: "g8xu4", hue: 300 },
  { id: "uniswap-foundation", name: "Uniswap Foundation", short: "Uniswap", orgUuid: "026zc", hue: 350 },
  { id: "arc", name: "Arc", short: "Arc", orgUuid: "tc25z", hue: 185 },
  { id: "hedera", name: "Hedera", short: "Hedera", orgUuid: "bdi3h", hue: 275 },
  { id: "arkiv", name: "Arkiv", short: "Arkiv", orgUuid: "nw0ep", hue: 30 },
  { id: "whitechain", name: "Whitechain", short: "Whitechain", orgUuid: "g3b9z", hue: 200 },
  { id: "ethereum-foundation", name: "Ethereum Foundation", short: "EF", orgUuid: "24tud", hue: 235 },
  { id: "ens", name: "ENS", short: "ENS", orgUuid: "bw7y9", hue: 210 },
  { id: "definitive", name: "Definitive", short: "Definitive", orgUuid: "x3j1y", hue: 150 },
  { id: "chainlink", name: "Chainlink", short: "Chainlink", orgUuid: "f8ku2", hue: 225 },
];

export const SPONSOR_BY_ID: Record<string, Sponsor> = Object.fromEntries(SPONSORS.map((s) => [s.id, s]));
export const SPONSOR_IDS = new Set<string>(SPONSORS.map((s) => s.id));

export function isAllowedSponsor(id: string | null | undefined): id is SponsorId {
  return !!id && SPONSOR_IDS.has(id);
}
