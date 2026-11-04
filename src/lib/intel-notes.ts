import type { SponsorId } from "./sponsors";

export interface SponsorNotes {
  patterns: string[];
  inspiration: string[];
  confidence: "high" | "medium" | "low";
  basis: string;
}

// Hand-written analysis after reading the verified 2026/2025 winners in this dataset.
// Every pattern names projects you can open on this page; ideas are suggestions, not facts.
export const NOTES: Partial<Record<SponsorId, SponsorNotes>> = {
  world: {
    confidence: "high",
    basis: "World prizes at every crawled 2026 event plus Taipei, Prague, Cannes, New Delhi and Buenos Aires 2025. 2025 counts are inflated by ~100 'World Pool Prize' awards; placed 2025 wins were mostly 'Best Mini App'.",
    patterns: [
      "Winners put a human check exactly where an AI agent would otherwise act alone: Airlock (human consent gateway), Lifeline (a verified human owes the agent's debt), Surety (insurance for agents), AgentGate (pay-per-call API gated by Agent Kit).",
      "\"Humans get different terms than bots\" is a recurring mechanic: Turing Swap and BookerBob price humans and bots differently; Proof-of-Human gives one raffle slot per verified human.",
      "Several winners pair World with a second sponsor's payment rail (x402 on Hedera, USDC on Arc), so the verified human gates a real money movement rather than a login.",
      "The focus moved from Mini Apps in 2025 to agents and human-approval layers in 2026; filter World + 2025 + 'Best Mini App' to see the older pattern.",
    ],
    inspiration: [
      "Mumbai's Agent Pass track asks for a denied/expired path where the protected action does not happen: design the failure path first, as the brief requires it in the demo.",
      "Pick the minimum credential (Proof of Human vs Passport vs Selfie Check) and say why; the IDKit brief judges that decision, not credential count.",
    ],
  },
  "1inch": {
    confidence: "high",
    basis: "Aqua tracks at Buenos Aires 2025 and four 2026 events; 2025 also had Fusion+, Limit Order Protocol and API tracks (Unite DeFi alone: 40+ prizes for porting Fusion+ to other chains).",
    patterns: [
      "Winners are market-structure ideas, not swap UIs: RiverSwap (auction-managed AMM), Solvent (solvency-aware quotes), ArcBook (makers publish executable curves), Lotus (directional liquidity for big holders).",
      "Derivatives built from Aqua positions recur: VexiHakari and Smile (options), TenorFi (fixed funding rates), Wamia (liquidation backstop).",
      "Formal or quantitative rigour places well: KSwap-VM formally verified SwapVM modules and took 3rd at Lisbon.",
      "Since Buenos Aires 2025 the 1inch tracks are Aqua-only; older Fusion+ / LOP winners show integration depth but not the current judging target.",
    ],
    inspiration: [
      "The Mumbai rules require onchain token transfers in the demo and a real commit history; plan a forked-mainnet demo script early.",
      "SwapVM custom opcodes score higher: a single novel instruction (e.g. an oracle-guarded or inventory-aware quote) is a focused, judge-legible contribution.",
    ],
  },
  "0g": {
    confidence: "medium",
    basis: "0G prizes at Cannes, New Delhi and Buenos Aires 2025 and Cannes, Open Agents and Lisbon 2026. Track names change every event, so match on themes rather than titles.",
    patterns: [
      "Agent swarms whose reasoning is stored and verifiable dominate: Alpha Dawg, Shawarma Orchestrate, DIVE all log decisions or evidence to 0G Storage and run inference on 0G Compute.",
      "Consumer products with an owned AI won the AI product track at Lisbon: 0run (an iNFT running coach) and Hands Unchained (book and drive a robot arm) — the second foreshadows Mumbai's Physical AI track.",
    ],
    inspiration: [
      "Mumbai's 0G PC track wants request IDs in the main flow and one sentence on what breaks without 0G: make the inference result the product (image/voice/video), not a chat wrapper.",
      "Physical AI is new for Mumbai; Hands Unchained is the closest verified precedent. A simulated robot with a safe-stop fallback is explicitly eligible.",
    ],
  },
  "uniswap-foundation": {
    confidence: "high",
    basis: "Uniswap Foundation prizes at most 2026 events (API integrations, stack contributions) and in 2025 almost entirely v4-hook tracks (Taipei, New York, New Delhi, Buenos Aires).",
    patterns: [
      "v4 hooks that encode a market rule win the stack track: OniBlock (AI-priced toxic-flow fee), Otter (MEV-resilient AMM), ClosingBell-Hook (market-calendar fees), TARE (measures what hooks take).",
      "API-track winners automate a decision for the user: Sentinel (portfolio stop-loss), Umbra (circuit breaker), Peregrine (signal-to-trade flows), Lotus.",
      "Cross-sponsor stacking is common: Kura, VexiHakari and Pool Party also won 1inch or ENS prizes.",
    ],
    inspiration: [
      "Mumbai requires a FEEDBACK.md plus the developer feedback form; winners whose README points to exact contracts and lines are easier to verify.",
      "Measurement and tooling for the hooks ecosystem (TARE) is a credible, less crowded angle than another hook-powered DEX.",
    ],
  },
  arc: {
    confidence: "high",
    basis: "Arc prizes at Cannes, New York, ETHOnline and HackMoney 2026; none in 2025. Arc is matched by its own ETHGlobal organization, separate from Circle.",
    patterns: [
      "Agent economies on USDC nanopayments recur: NanoCrawl (agents pay per page), VEIL VPN (pay-as-you-go VPN), Mars (agents buy verified skills), bitrouter (agents pay subagents).",
      "Real financial products with stablecoin settlement win the smart-contract tracks: Onda (per-play artist payouts), PayMate (PSP credit), Manila (private payroll and vesting), Thurman Protocol (loan sales).",
    ],
    inspiration: [
      "Every Mumbai Arc prize requires Arc Studio as the starting point and a shareable Studio URL; past winners predate Studio, so their architectures are references, not templates.",
      "The Discovery API consumer-agent track maps closely onto NanoCrawl/Mars-style ideas, but with spend limits and a mobile, no-crypto UX as the judged core.",
    ],
  },
  hedera: {
    confidence: "high",
    basis: "Hedera prizes at Prague, Cannes, New York, New Delhi, ETHOnline and Buenos Aires 2025 (Hedera EVM, AI on Hedera, Agent Kit tracks) and four 2026 events (agentic payments, tokenization, no-Solidity).",
    patterns: [
      "x402 pay-per-call agents are the main agentic-payments winner shape: Turnstile, AutoVoyage, Glassbox402, Carpool, AgentGate (also a World winner).",
      "Invoices and receivables are the favourite tokenization asset: Facture, Finvoice, cashmeifyoucan, Wafer; NameGate used ENSv2 subnames as KYC roles.",
      "No-Solidity winners lean on HCS as an audit log or coordination layer (DIVE's HCS commit-reveal, Ognef action trails, Proof of Plate passports).",
    ],
    inspiration: [
      "Mumbai's x402 track requires a settled Hedera transaction ID in the README and a HashScan link in the video; design the demo around one visible paid request.",
      "Spending controls, HCS audit logs and ERC-8004/HCS-14 identity are listed as extra points, and each appears in at least one past winner.",
    ],
  },
  ens: {
    confidence: "high",
    basis: "ENS prizes at every crawled event. 2026 counts are inflated by large 'Integrate ENS' pool prizes (New York, HackMoney); 2025 wins were mostly 'Most creative use of ENS'.",
    patterns: [
      "Names as agent identity and permission scope is the dominant theme: Ghost in the Machine, Capsule, allowance.eth, ENS-bound agent auth, Aegis.",
      "ENSv2 winners use the new primitives directly: Relay (Enhanced Access Control delegation), ENS Drive (team sharing over subnames), Herit (inheritance via subnames), Radius (subname as infra credential).",
      "Pool-prize winners are counted as wins but are a weaker signal than placed prizes; filter by the exact track to separate them.",
    ],
    inspiration: [
      "Mumbai requires ENSv2 on mainnet or Sepolia, a live demo and no hard-coded values; Tokyo and ETHOnline ENSv2 winners are the most relevant references.",
      "\"Agents as namespaces with their own permissions\" is explicitly called out as bonus points in the current brief.",
    ],
  },
  chainlink: {
    confidence: "medium",
    basis: "Chainlink prizes at Cannes, New York and Buenos Aires 2025 (CCIP/CCT, 'Connect the World', CRE) and most 2026 events (CRE, confidential workflows). Placements are rarely published.",
    patterns: [
      "CRE is used as the off-chain brain that checks something before money moves: ENShell (blocks prompt-injected transactions), Aegis (AI review of agent skills), Vouch DeFi (credit decisions), Canary (prediction-market-priced insurance).",
      "Financial-infrastructure framing wins: OpenCompliance, Meridian (treasury agent), DeltaFX (FX insurance), Thurman Protocol.",
    ],
    inspiration: [
      "Mumbai's CRE track accepts a CLI simulation instead of deployment, which lowers risk; the CCIP track needs a real state change via CCIP in a contract.",
      "2025 CCIP/CCT winners (Cannes and New York 2025) are the nearest references for Mumbai's CCIP 2.0 track; no CCIP 2.0 winner exists yet in the dataset.",
    ],
  },
  arkiv: {
    confidence: "low",
    basis: "No Arkiv prize found in the crawled events. Ideas come from the current brief and adjacent verified winners.",
    patterns: [
      "Closest verified precedents are data-registry projects for other sponsors: AgentIndex and AgentRankr (ERC-8004 agent indexes), ZoneProof (zoning data onchain), Junto (ENS records as the data layer).",
    ],
    inspiration: [
      "The Mirror track rewards reach: pick public data many Ethereum developers already query (token lists, chain registries, function signatures) and ship a re-runnable import script.",
      "Judging is four equal files in /arkiv/; treat friction.md and why-arkiv.md as deliverables from day one.",
    ],
  },
  whitechain: {
    confidence: "low",
    basis: "No Whitechain prize found in the crawled events. Whitechain is never inferred from Optimism awards.",
    patterns: [
      "Adjacent verified winners for merchant stablecoin flows: AnyAsset Checkout (any asset to merchant USDC), Access0x1 (gas-free commerce), Deflow (compliant checkout gateway).",
      "For RWA lifecycle ideas, Facture, cashmeifyoucan and Bailiff show invoice and restricted-asset designs that judges rewarded elsewhere.",
    ],
    inspiration: [
      "Every Whitechain track requires a USDT payment on Whitechain Sepolia in the main flow and an explorer link; plain transfers and tip jars are explicitly excluded.",
      "\"Payments nobody notices\" maps to gasless checkout or x402 agent payments with a sponsor-funded relayer; explain relayer funding and drain protection.",
    ],
  },
  "ethereum-foundation": {
    confidence: "low",
    basis: "No Ethereum Foundation prize found in the crawled events. ETHGlobal's own finalist awards are never counted as EF prizes.",
    patterns: [
      "Adjacent verified winners on CROPS-like properties: Better Wallet (airgapped hardware wallet), UNSU (wallet with no app or account), Pampalo Private Swap, Lortnoc Tahc (private messages in public channels).",
    ],
    inspiration: [
      "Anon-RPC judging weighs how much app traffic goes through it; a fork of an existing dApp with all reads routed via Anon-RPC is a concrete, measurable target.",
      "CROPS submissions need a CROPS section in the README and a demo moment where the property matters (switch off the backend, swap the RPC).",
    ],
  },
  definitive: {
    confidence: "low",
    basis: "No Definitive prize found in the crawled events. Ideas come from the current brief and adjacent trading winners.",
    patterns: [
      "Adjacent verified trading-agent winners: Peregrine (signal to automated trade), Stream Vaults (DCA agent), Sentinel (stop-loss), Tap Tap Revolution (social price battles).",
    ],
    inspiration: [
      "The social track wants advanced orders (DCA, limit, TWAP, bracket) at the core of a shared experience, such as copy trading or leaderboards, with onchain execution in the demo.",
      "Submission also requires a demo video posted on Discord and X tagging @DefinitiveFi.",
    ],
  },
};
