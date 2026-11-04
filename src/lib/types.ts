import type { SponsorId } from "./sponsors";

export interface PublicAward {
  kind: "finalist" | "sponsor";
  sponsorId: SponsorId | null; // null only for finalist
  track: string | null; // original track name exactly as published
  placement: string | null; // only when ETHGlobal states it
  rank: number | null;
  amount: number | null; // listed tier value from the official prize table, when shown
  pool: boolean;
  evidence: string;
}

export interface ProjectSummary {
  uuid: string;
  slug: string;
  name: string;
  tagline: string | null;
  event: string;
  eventName: string;
  year: number;
  eventStart: string | null;
  isFinalist: boolean;
  awards: PublicAward[]; // sponsor awards (allowlisted) + finalist
  techs: string[];
  mentions: SponsorId[]; // text mentions only; NEVER wins
  repo: string | null;
  demo: string | null;
  hasVideo: boolean;
  url: string;
  verification: string;
}

export interface ProjectDetail extends ProjectSummary {
  description: string | null;
  howItsMade: string | null;
  autoSummary: string | null;
  video: string | null;
  youtubeId: string | null;
  fetchedAt: string | null;
  parseSource: string | null;
  parseErrors: string[];
}

export interface EventInfo {
  slug: string;
  name: string;
  year: number;
  startTime: string | null;
  status: string;
  projectsListed: number;
  included: number;
  finalists: number;
  listingComplete: boolean;
}

export interface Meta {
  lastSync: string | null;
  total: number;
  finalists: number;
  bountyWinners: number;
  both: number;
  years: number[];
}
