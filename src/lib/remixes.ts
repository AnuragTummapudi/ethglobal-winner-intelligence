/**
 * Remixes: winning projects from other 2025–2026 hackathons, rebuilt for ETHGlobal Mumbai 2026
 * with one added feature and mapped to current Mumbai tracks.
 *
 * - `source` facts come from the official winners announcements linked in `source.url`.
 * - `stack` uses exact Mumbai 2026 track UUIDs; prize values resolve from the official page data.
 * - `check` is a regex run live over verified ETHGlobal winners to show whether the shape already won there.
 * - `precedents` are verified ETHGlobal projects by UUID (clickable, with their real awards).
 */

export interface Remix {
  slug: string;
  name: string;
  source: { project: string; event: string; placement: string; prize?: string; url: string; summary: string };
  pitch: string;
  extra: string;
  stack: { track: string; role: string }[];
  why: string[];
  build: string[];
  demo: string;
  risks: string[];
  check: { label: string; rx: string };
  precedents: { uuid: string; note: string }[];
  pick?: string; // set for the recommended top picks
}

export const SOURCES = [
  { name: "Convergence: A Chainlink Hackathon", when: "Winners announced Apr 6, 2026", scale: "554 CRE submissions", url: "https://chain.link/blog/convergence-hackathon-winners" },
  { name: "Solana Cypherpunk (Colosseum)", when: "Winners announced Dec 13, 2025", scale: "9,000+ participants, 1,576 projects", url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/" },
  { name: "2025 Hedera Africa Hackathon", when: "Winners announced Apr 29, 2026", scale: "13,000+ developers, 1,300+ projects, $1M prizes", url: "https://www.hashgraph.swiss/news-all/2025-hedera-africa-hackathon-announces-winners-officially-becomes-the-largest-web3-hackathon-globally" },
  { name: "Agentic Commerce on Arc (lablab.ai)", when: "Jan 9–24, 2026", scale: "1,200+ participants, 222 teams", url: "https://lablab.ai/ai-articles/agentic-commerce-on-arc-ai-hackathon" },
  { name: "ETHDenver 2026 BUIDLathon (Devfolio)", when: "Feb 2026", scale: "750+ builders, 186 projects", url: "https://x.com/devfolio/status/2026010775270334739" },
];

export const REMIXES: Remix[] = [
  {
    slug: "sentinel-hook",
    name: "SentinelHook",
    pick: "Highest prize total, and Uniswap + Chainlink both reward guard-rail tooling.",
    source: {
      project: "SentinelCRE",
      event: "Chainlink Convergence 2026",
      placement: "CRE & AI · 1st",
      url: "https://chain.link/blog/convergence-hackathon-winners",
      summary: "An autonomous agent that watches onchain activity with CRE + AI and triggers circuit breakers or withdrawal pauses before an exploit lands.",
    },
    pitch: "The same anomaly watcher, but the brake is a Uniswap v4 hook. A CRE workflow scores each pool (oracle deviation, sudden liquidity pulls, price impact spikes) and writes a pause flag; the pool's hook reads it in beforeSwap and stops trading on that one pool instead of a whole protocol.",
    extra: "World ID Agent Pass on unpause: only a verified human can lift the brake, and an expired or denied check keeps the pool paused.",
    stack: [
      { track: "w9szr", role: "CRE workflow combining onchain pool data with external price APIs to score anomalies and write the pause flag." },
      { track: "8ya3w", role: "A v4 hook that enforces the pause per pool: tooling the whole Uniswap ecosystem can reuse." },
      { track: "yjusb", role: "The unpause is the protected action; the denied path keeps trading halted." },
    ],
    why: [
      "SentinelCRE won 1st in CRE & AI out of 554 CRE submissions, so Chainlink judges already reward this shape.",
      "At ETHGlobal, Umbra (an ‘autonomous DeFi circuit breaker’) took Uniswap 3rd in Lisbon 2026, but it evacuates a user's funds; nobody has paused a pool at the hook level.",
      "Uniswap + Chainlink is a natural pair: the hook needs an off-chain signal and CRE provides it without a centralized keeper.",
    ],
    build: [
      "CRE workflow on a schedule: read pool state + an external price feed, compute a risk score, write setPaused(pool, true) when it crosses a threshold.",
      "Guardian contract stores the flag; the hook's beforeSwap reverts while paused.",
      "Unpause requires a World ID Agent Pass verification validated server-side, then a signed call.",
      "Dashboard: pools, scores, pause history.",
    ],
    demo: "Manipulate a test pool's price on a fork; within one CRE run the hook blocks swaps; an unverified unpause attempt fails, a verified one succeeds.",
    risks: ["False pauses hurt LPs: show the score inputs and make pauses time-limited.", "CRE simulation is enough for Chainlink's prize, but rehearse the timing."],
    check: { label: "circuit breakers / pause guards", rx: "circuit breaker|withdrawal pause|pause (?:the )?(?:pool|protocol|swaps)" },
    precedents: [
      { uuid: "044g4", note: "Umbra: DeFi circuit breaker that evacuates funds; Uniswap 3rd." },
      { uuid: "yaqmj", note: "Sentinel: portfolio stop-loss to stables; Uniswap 1st." },
    ],
  },
  {
    slug: "plush-0g",
    name: "Gudda: a 0G companion",
    pick: "No precedent at ETHGlobal, it matches an idea 0G names in its own brief, and it's a physical demo.",
    source: {
      project: "PlaiPin",
      event: "Solana Cypherpunk 2025",
      placement: "Undefined track · 3rd",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "A plush robot companion with a protocol for peer-to-peer exchange.",
    },
    pitch: "A plush toy with a microphone and speaker (ESP32 or a phone inside) whose voice understanding and decisions run on 0G Private Computer, with its memory of the child's conversations kept on 0G Storage instead of a vendor cloud. 0G's Physical AI brief asks for exactly this: an open, verifiable alternative to Meta's Muse assistant on a pocket device or desktop companion, with memory on 0G Storage and sealed inference.",
    extra: "World ID Agent Pass gate for purchases: if the toy wants to buy a story pack or game, a parent must pass a fresh verification first.",
    stack: [
      { track: "m16hn", role: "0G decides in the loop (speech + decision model), with an episode log on 0G Storage and a safe-stop when 0G is unreachable. The real-hardware prize is in the same track." },
      { track: "yjusb", role: "Parent approval is the protected action; a denied check cancels the purchase." },
    ],
    why: [
      "PlaiPin placed 3rd in Cypherpunk's Undefined track among 1,576 projects.",
      "No verified ETHGlobal project has built a companion device, and physical builds are over-represented among 2026 finalists.",
      "Hands Unchained won both 0G and World at Lisbon 2026 and reached the finals: the same sponsor pairing with a physical demo.",
    ],
    build: [
      "Device: ESP32 with mic/speaker streaming audio to a small relay (or a phone app inside the toy).",
      "0G PC: whisper-large-v3 for speech, an LLM for the reply, request IDs logged per turn.",
      "Memory: summaries written to 0G Storage; the parent dashboard can read or delete them.",
      "Safe stop: if 0G times out, the toy says it needs a moment and stops; it never invents a reply.",
      "Purchases: the toy proposes, the parent approves with Agent Pass, the backend validates before paying.",
    ],
    demo: "Talk to the toy on stage; show the 0G request IDs and the memory entry on 0G Storage; the toy asks to buy a story pack, the parent declines, nothing is bought.",
    risks: ["Audio latency: keep replies short and stream the first words.", "Children's data: keep memory under the parent's control and say so in the README."],
    check: { label: "companion devices / AI toys", rx: "companion (?:robot|device|toy)|plush|robot pet|ai toy" },
    precedents: [{ uuid: "6kdf3", note: "Hands Unchained: physical robot + 0G + World; finalist." }],
  },
  {
    slug: "rwa-dark-pool",
    name: "Hedera Dark Pool",
    pick: "Every ETHGlobal project that described a dark pool reached the finals.",
    source: {
      project: "SSL — Stealth Settlement Layer",
      event: "Chainlink Convergence 2026",
      placement: "Privacy · 1st",
      url: "https://chain.link/blog/convergence-hackathon-winners",
      summary: "A dark-pool style venue for tokenized real-world assets: verified participants match trades without revealing orders, with compliance enforced through World ID and Chainlink ACE.",
    },
    pitch: "A private matching venue for tokenized bonds. Verified participants submit encrypted orders; a CRE workflow matches them off-chain in confidential compute and only the fills are written onchain. Settlement is delivery-versus-payment between the bond token and a stablecoin on Hedera.",
    extra: "The asset is issued with Hedera's Asset Tokenization Studio as an ERC-3643 bond, so transfer restrictions hold even inside the dark pool.",
    stack: [
      { track: "8b1iq", role: "Issue and manage the bond with ATS (coupon schedule, freeze); the dark pool is the secondary market Hedera's brief lists as an idea." },
      { track: "r9s3z", role: "IDKit Passport or Proof of Human as the minimum credential to join the venue." },
      { track: "w9szr", role: "CRE workflow that receives orders, matches them privately and writes settlement instructions." },
    ],
    why: [
      "SSL won Chainlink's Privacy track 1st; TACIT (private OTC delivery-versus-payment) shared 2nd, so private institutional settlement is a judged favourite.",
      "All three ETHGlobal projects whose write-ups describe a dark pool (UniPerp, Nox, PonyHof) were finalists.",
      "Hedera's tokenization winners are concrete instruments (Facture, Rialto, Wafer); a secondary market for them is the next step.",
    ],
    build: [
      "ATS: issue a bond with a coupon schedule and KYC allowlist on Hedera testnet.",
      "Order intake: participants verify with IDKit, then submit encrypted orders to the CRE workflow.",
      "Matching: price-time priority inside the workflow; publish only fills.",
      "Settlement: atomic swap of bond token and USDC (HTS) between matched parties; HashScan links.",
    ],
    demo: "Two verified traders submit hidden orders; the book is never shown; the fill settles atomically and a non-allowlisted wallet cannot receive the bond.",
    risks: ["Confidential compute access for CRE may be limited; fall back to a TEE you control and state the trust model.", "Three integrations: build issuance and settlement first, matching privacy second."],
    check: { label: "dark pools / private order matching", rx: "dark pool|private order ?book|hidden orders" },
    precedents: [
      { uuid: "g9sx1", note: "UniPerp: finalist whose write-up describes a dark pool; Uniswap." },
      { uuid: "fah3x", note: "Nox: finalist whose write-up describes a dark pool." },
      { uuid: "65wtr", note: "PonyHof: finalist whose write-up describes a dark pool." },
      { uuid: "psod2", note: "Rialto: lending for tokenized securities on Hedera." },
    ],
  },
  {
    slug: "remit-claim",
    name: "Ghar Bhejo",
    pick: "A strong Mumbai story with almost no precedent.",
    source: {
      project: "Credible",
      event: "Solana Cypherpunk 2025",
      placement: "Stablecoin track · 2nd",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "Stablecoin rails for remittances to India.",
    },
    pitch: "A worker in Dubai sends USDT home; the family in India gets a link, opens it on a basic smartphone and claims the money without installing a wallet, buying gas or seeing a seed phrase. The sender's business partner covers gas through a relayer.",
    extra: "ENSv2 subnames are created at claim time (e.g. ramesh.gharbhejo.eth), so the next transfer goes to a name instead of a 42-character address.",
    stack: [
      { track: "z5agf", role: "Payer and recipient never see a crypto step; the business-side relayer pays gas, with drain protection explained." },
      { track: "k58en", role: "A platform-run ENSv2 registry issuing recipient subnames at claim." },
      { track: "r9s3z", role: "One claim per verified human, so a link forwarded to strangers can't be drained by bots." },
    ],
    why: [
      "Credible placed 2nd in Cypherpunk's Stablecoin track, the largest crypto hackathon to date.",
      "Only one verified ETHGlobal project (PULSEREMIT) targeted remittance, so the theme is open.",
      "Whitechain's Scale track names ‘zero crypto steps visible’ as what it wants to see.",
    ],
    build: [
      "Whitechain Sepolia: claimable transfer contract; sender deposits test USDT with a claim secret.",
      "Relayer: submits the claim with a sponsored-gas path; per-sender gas budgets.",
      "Claim page: phone-number style link, IDKit check, then ENSv2 subname issued to the new embedded wallet.",
      "Stays in USDT: Whitechain won't place custodial conversion into a local-currency token, so cash-out is out of scope.",
    ],
    demo: "Send 100 USDT from one phone, claim it on another with no wallet installed, and watch ramesh.gharbhejo.eth appear and receive a second transfer by name.",
    risks: ["Whitechain requires verified contracts on chain 1874 and a USDT payment in the main flow.", "Avoid presenting fiat off-ramp features."],
    check: { label: "remittance", rx: "remittance|send money home" },
    precedents: [{ uuid: "u8aak", note: "PULSEREMIT: the only remittance project in the dataset; ENS." }],
  },
  {
    slug: "bnpl",
    name: "Baad Mein",
    pick: "Untouched at ETHGlobal, and it won $25k at Solana's biggest hackathon.",
    source: {
      project: "Yumi Finance",
      event: "Solana Cypherpunk 2025",
      placement: "DeFi track · 1st",
      prize: "$25,000",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "Onchain buy-now-pay-later covering underwriting through loan origination.",
    },
    pitch: "A checkout widget where a shop gets paid in full in USDT while the customer pays in three monthly instalments. A lender pool fronts the money; the instalments are permit-based pulls the customer can see and cancel ahead of time.",
    extra: "World ID gives one credit line per verified human, the cheapest defence against people opening many accounts to default on.",
    stack: [
      { track: "xbmba", role: "A drop-in checkout that goes past the first payment (instalments, early repayment, refunds), as Whitechain's Operate track asks." },
      { track: "r9s3z", role: "Proof of Human as the minimum credential for opening a credit line." },
      { track: "w9szr", role: "CRE workflow pulling off-chain signals for the credit limit and reminders before each instalment." },
    ],
    why: [
      "Yumi Finance won Cypherpunk's DeFi track 1st place ($25,000).",
      "Zero verified ETHGlobal projects built buy-now-pay-later.",
      "Whitechain explicitly gives extra credit when a flow goes past the first payment (renewals, refunds).",
    ],
    build: [
      "Lender pool contract on Whitechain Sepolia funds the merchant immediately in test USDT.",
      "Instalment schedule with permit-based pulls; late and early repayment paths.",
      "IDKit gate before the first purchase; one line per nullifier.",
      "Merchant and customer views; CRE reminder workflow.",
    ],
    demo: "Buy a 3,000-rupee-equivalent item in USDT, see the merchant paid in full, then run the first instalment and an early payoff.",
    risks: ["Credit products are regulated; present as a testnet prototype.", "Keep underwriting simple and explain it."],
    check: { label: "buy now, pay later", rx: "buy now,? pay later|\\bbnpl\\b|pay in (?:3|three|instal)" },
    precedents: [
      { uuid: "8h457", note: "AnyAsset Checkout: merchant-settled checkout; Arc 2nd." },
      { uuid: "n8ot7", note: "AutoPay: crypto subscriptions; finalist." },
    ],
  },
  {
    slug: "tap-bands",
    name: "Tap Bands",
    source: {
      project: "TAPL",
      event: "Chainlink Convergence 2026",
      placement: "Prediction Markets · 1st",
      url: "https://chain.link/blog/convergence-hackathon-winners",
      summary: "Tap-trading on BTC: pick a $20 price band and a 5-second window; payouts are priced with Brownian-bridge maths and settled by an oracle.",
    },
    pitch: "The same one-tap price-band game for ETH, but the other side of every bet is a 1inch Aqua maker: one shared balance quotes every band and window.",
    extra: "Band pricing lives in a custom SwapVM instruction, so any Aqua maker can reuse it (1inch scores SwapVM work higher).",
    stack: [
      { track: "ofssk", role: "Aqua app with a custom SwapVM pricing instruction for time-bounded bands." },
      { track: "8ya3w", role: "Makers hedge net exposure through a Uniswap v4 pool." },
      { track: "w9szr", role: "CRE settles each window from aggregated prices and writes the outcome." },
    ],
    why: [
      "TAPL won Chainlink's Prediction Markets track 1st.",
      "Prediction markets are 2.2× more common among ETHGlobal finalists than other winners; OddsFlow (one balance, many markets) took 1inch 1st and the Tokyo finals.",
      "Tap-band trading itself has no ETHGlobal precedent.",
    ],
    build: [
      "SwapVM instruction: price = f(distance to band, window length, volatility) using a closed-form Brownian-bridge probability.",
      "Aqua position funds all bands; per-window exposure caps.",
      "CRE settlement every window; Uniswap v4 hedge for the maker.",
      "Mobile tap UI with a live price ribbon.",
    ],
    demo: "Tap three bands in 15 seconds, watch two settle via CRE, and show the maker's single Aqua balance moving.",
    risks: ["Fixed-point maths in the opcode is the hard part.", "Frame it as a testnet game to avoid gambling concerns."],
    check: { label: "tap / short-window price bets", rx: "tap[- ]to[- ]trade|tap trading|price band|binary (?:option|market)" },
    precedents: [
      { uuid: "fwsnb", note: "OddsFlow: many markets, one balance; 1inch 1st + finalist." },
      { uuid: "j9e7x", note: "PulsePlay: real-time micro prediction markets; finalist." },
    ],
  },
  {
    slug: "metered-mcp",
    name: "Metered MCP",
    source: {
      project: "MCPay (+ Corbits)",
      event: "Solana Cypherpunk 2025",
      placement: "Stablecoin 1st · Infrastructure 2nd",
      prize: "$25,000 (MCPay)",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "MCPay connects MCP servers to x402 payments; Corbits is an open-source x402 endpoint dashboard for merchants.",
    },
    pitch: "Wrap any MCP server so each tool call is priced and paid over x402 on Hedera, with a dashboard showing revenue per tool. Hedera's brief lists ‘a metered MCP server whose tools charge per call’ as an idea.",
    extra: "Every paid call is logged to an HCS topic (a tamper-evident audit trail, an extra point in Hedera's brief), and expensive tools require a World ID Agent Pass approval from the agent's owner.",
    stack: [
      { track: "9rn7y", role: "x402-protected tool endpoints settling on Hedera, called by an agent with no human under its budget." },
      { track: "yjusb", role: "Owner approval above a price threshold; the denied path blocks the call." },
    ],
    why: [
      "MCPay won Cypherpunk's Stablecoin track 1st ($25,000); Corbits took Infrastructure 2nd.",
      "At ETHGlobal, MCP + x402 projects are crowded (22) but finalist-heavy (8), e.g. OnchainRouter and Glassbox402.",
      "AgentGate (x402 on Hedera + World Agent Kit) already won World 1st at Cannes 2026.",
    ],
    build: [
      "MCP proxy: reads a pricing manifest per tool and returns HTTP 402 with a Hedera quote.",
      "Facilitator from the Hedera docs; HBAR or HTS USDC.",
      "HCS topic per server; dashboard reads it via the mirror node.",
      "Agent Pass check for tools above the threshold.",
    ],
    demo: "Claude-style agent calls three tools, pays per call (HashScan links), and a costly tool waits for the owner's approval.",
    risks: ["Crowded theme: lead with the HCS audit and per-tool dashboard."],
    check: { label: "MCP + x402", rx: "\\bmcp\\b[\\s\\S]{0,200}x402|x402[\\s\\S]{0,200}\\bmcp\\b" },
    precedents: [
      { uuid: "qyepd", note: "Glassbox402: analytics for x402 APIs; Hedera + finalist." },
      { uuid: "8r4jm", note: "OnchainRouter: agents discover and pay tools via x402; finalist." },
    ],
  },
  {
    slug: "revenue-notes",
    name: "Dukaan Notes",
    source: {
      project: "attn.markets (+ Bore.fi)",
      event: "Solana Cypherpunk 2025",
      placement: "Undefined 1st · RWA 2nd",
      prize: "$25,000 (attn.markets)",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "attn.markets tokenizes revenues to bank onchain businesses; Bore.fi tokenizes SME private equity.",
    },
    pitch: "A Mumbai shop raises working capital by selling a revenue-share note: investors fund it in USDT, and a fixed share of every future sale flows back to note holders until the cap is reached.",
    extra: "No revenue oracle is needed: sales arrive through an onchain checkout contract, so the note contract splits each payment as it lands.",
    stack: [
      { track: "95mkr", role: "Real transfer rules (investor allowlist, cap, maturity) and a full lifecycle step: issuance, then repayment from sales." },
      { track: "w9szr", role: "CRE workflow that reports off-chain sales (e.g. card or UPI totals) for shops not yet fully onchain." },
    ],
    why: [
      "attn.markets won Cypherpunk's Undefined track 1st; Bore.fi took RWA 2nd.",
      "Zero verified ETHGlobal projects tokenized business revenue.",
      "Whitechain's Tokenize track asks for enforced rules plus a full lifecycle step with every payment in USDT.",
    ],
    build: [
      "Note contract on Whitechain Sepolia: allowlist, revenue share %, cap, maturity.",
      "Checkout contract routes each sale: merchant share and note share.",
      "Investor dashboard: repaid so far, remaining cap.",
      "CRE workflow for off-chain sales attestations.",
    ],
    demo: "Two investors fund a note; ten checkout payments arrive; the repayment bar fills live on the explorer.",
    risks: ["Securities rules: keep investors allowlisted and say it's a testnet demo."],
    check: { label: "revenue-based financing", rx: "revenue[- ]based financ|revenue[- ]share (?:note|token)|tokeniz\\w* (?:future )?revenue" },
    precedents: [{ uuid: "jy21t", note: "Facture: invoices priced as zero-coupon bonds; Hedera." }],
  },
  {
    slug: "open-hw-wallet",
    name: "Tijori",
    source: {
      project: "Unruggable",
      event: "Solana Cypherpunk 2025",
      placement: "Grand Champion",
      prize: "$30,000",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "A new hardware wallet and companion app built for Solana.",
    },
    pitch: "An open ESP32 hardware wallet for Ethereum whose companion app is built around CROPS: every read goes through Anon-RPC, and the app proves that the firmware on the device matches the public repository.",
    extra: "The device screen shows ENS names (resolved privately) instead of hex addresses before you sign.",
    stack: [
      { track: "e3u4m", role: "A wallet where privacy and verifiable builds are the reason it exists; EF places a project in at most one EF prize, so Anon-RPC is the alternative pick." },
      { track: "k58en", role: "ENSv2 names resolved and displayed on the device for clear signing." },
    ],
    why: [
      "Unruggable was Cypherpunk's Grand Champion ($30,000).",
      "At ETHGlobal, the LeekDIY hardware wallet reached the ETHOnline 2026 finals; hardware wallets are a proven finalist shape.",
      "EF's CROPS brief lists ‘a tool that proves the shipped frontend or extension matches the public repo’ as an idea.",
    ],
    build: [
      "Firmware: ESP32 with secure element if available; reproducible build + published hash.",
      "Companion: Anon-RPC transport for all reads; firmware attestation check.",
      "ENS resolution through Anon-RPC; name shown on device.",
      "README with the CROPS section (C/O/P/S lines).",
    ],
    demo: "Pair the device, show the firmware hash match, sign a transfer to alice.eth with the name on screen, and show zero direct RPC calls in the traffic log.",
    risks: ["Hardware time sink: start from an existing ESP32 signing library."],
    check: { label: "hardware wallets", rx: "hardware wallet" },
    precedents: [{ uuid: "5qssg", note: "LeekDIY hardware wallet: finalist." }],
  },
  {
    slug: "kirana-atm",
    name: "Kirana ATM",
    source: {
      project: "Solana ATM",
      event: "Solana Cypherpunk 2025",
      placement: "Undefined track · 4th",
      url: "https://blog.colosseum.com/announcing-the-winners-of-the-solana-cypherpunk-hackathon/",
      summary: "A physical machine backed by a peer-to-peer cash/stablecoin liquidity pool.",
    },
    pitch: "Turn a neighbourhood shop (kirana) into a cash-in/cash-out point: a customer hands over cash and receives USDC, or the reverse. The stablecoin side sits in a conditional escrow that releases only when both sides confirm, with an onchain dispute path.",
    extra: "World ID sets per-human daily limits, so a shop can serve strangers without becoming a laundering point.",
    stack: [
      { track: "wbfrd", role: "Conditional escrow with onchain dispute and automatic release in USDC, built in Arc Studio." },
      { track: "r9s3z", role: "Proof of Human (or Passport) as the minimum credential for per-person limits." },
    ],
    why: [
      "Solana ATM placed 4th in Cypherpunk's Undefined track.",
      "No verified ETHGlobal project built a cash point.",
      "Arc's stablecoin-logic brief lists conditional escrow with onchain dispute and automatic release first.",
    ],
    build: [
      "Arc Studio: escrow contract with confirm, timeout and dispute paths.",
      "Shopkeeper app and customer app with QR handshake.",
      "IDKit verification and per-nullifier daily limits.",
      "Architecture diagram, frontend and backend as Arc requires.",
    ],
    demo: "Customer scans the shop's QR, the escrow locks 20 USDC, both confirm the cash handover, funds release; a second attempt over the limit is refused.",
    risks: ["Cash handling is regulated: present as a prototype.", "Arc Studio must be the starting point."],
    check: { label: "cash points / ATMs", rx: "\\batm\\b|cash[- ]in|cash[- ]out point|cash machine" },
    precedents: [{ uuid: "vpmw2", note: "Clawback: escrow with disputes on Arc; ENS." }],
  },
  {
    slug: "payout-router",
    name: "Payout Router",
    source: {
      project: "Effisend X Africa",
      event: "2025 Hedera Africa Hackathon",
      placement: "Cross-track 3rd · AI & DePIN 1st",
      prize: "$60,000 (cross-track)",
      url: "https://www.hashgraph.swiss/news-all/2025-hedera-africa-hackathon-announces-winners-officially-becomes-the-largest-web3-hackathon-globally",
      summary: "An AI-powered payment routing layer connecting incompatible payment rails.",
    },
    pitch: "An agent that picks the cheapest way to move a freelancer's payout across chains and assets, explains the fee in plain words, and executes only after the user approves.",
    extra: "Non-USDC assets move through Arc's Bridge Kit (CCTP for expanded assets), with CCIP as the second route the agent compares against.",
    stack: [
      { track: "uh13o", role: "Bridge Kit for non-USDC assets, settling to USDC/EURC on Arc; built in Arc Studio." },
      { track: "wmn3c", role: "CCIP inside the router contract as the alternative route, a real state change." },
    ],
    why: [
      "Effisend X Africa took 3rd overall ($60,000) and 1st in AI & DePIN at the largest Web3 hackathon of 2025.",
      "Payment routing has only weak precedent in the ETHGlobal data.",
      "No CCIP 2.0 winner exists in the ETHGlobal dataset yet.",
    ],
    build: [
      "Quote both routes (Bridge Kit and CCIP), score cost and time, explain the choice.",
      "Router contract executes the chosen route; receipts linked.",
      "Arc Studio project URL, architecture diagram, frontend + backend.",
    ],
    demo: "Pay out 500 EURC to a freelancer: the agent shows both routes with fees, the user approves, and the funds land on Arc.",
    risks: ["Bridge Kit asset support changes; confirm the asset list on day one."],
    check: { label: "payment routing", rx: "payment rout|route (?:the )?payments?|cheapest route" },
    precedents: [{ uuid: "dude7", note: "Magnee: cross-chain payments router as a browser extension; ENS + finalist." }],
  },
  {
    slug: "solar-certs",
    name: "Chhat Solar Certificates",
    source: {
      project: "Carboni (+ GreenAfrica)",
      event: "2025 Hedera Africa Hackathon",
      placement: "Cross-track 2nd · DLT for Operations 1st",
      prize: "$70,000 (Carboni) · $100,000 (GreenAfrica, 1st)",
      url: "https://www.hashgraph.swiss/news-all/2025-hedera-africa-hackathon-announces-winners-officially-becomes-the-largest-web3-hackathon-globally",
      summary: "Carboni: infrastructure for proving and trading verified renewable energy credentials. GreenAfrica: an environmental verification platform.",
    },
    pitch: "Mumbai housing societies with rooftop solar log meter readings to an HCS topic; verified kilowatt-hours mint certificate tokens on HTS that companies can buy and retire.",
    extra: "Arkiv holds the public certificate registry: each certificate is an entity anyone can query, and it expires when retired, so double-counting is visible.",
    stack: [
      { track: "cxton", role: "No Solidity: HCS for readings, HTS for certificates, Scheduled Transactions for retirement, plus the mirror node." },
      { track: "pu312", role: "Certificates as Arkiv entities with owners and expirations that change what buyers see." },
      { track: "w9szr", role: "CRE workflow pulling meter data from the inverter API and signing readings." },
    ],
    why: [
      "GreenAfrica (1st, $100,000) and Carboni (2nd, $70,000) topped the largest Web3 hackathon of 2025.",
      "Only one verified ETHGlobal project touched renewable-energy certificates.",
      "Arkiv's ‘does each feature change something users see’ criterion maps directly to expiring certificates.",
    ],
    build: [
      "Meter simulator or inverter API; CRE signs and posts readings to HCS.",
      "HTS certificate token per verified MWh; retirement via scheduled transaction.",
      "Arkiv entity per certificate; buyer view queries unexpired ones; the four /arkiv files.",
    ],
    demo: "A society's readings arrive, a certificate mints, a company retires it, and the Arkiv entity expires from the public list.",
    risks: ["Measurement trust: say which party signs readings and why."],
    check: { label: "renewable energy / carbon certificates", rx: "renewable energy|energy certificate|carbon credit" },
    precedents: [{ uuid: "1g67h", note: "SmartMarket: the closest ETHGlobal precedent; Hedera." }],
  },
  {
    slug: "fit-0g",
    name: "Rep Rewards",
    source: {
      project: "OnlyGains.ai",
      event: "ETHDenver 2026 BUIDLathon",
      placement: "Futurllama track · Top 10",
      url: "https://x.com/devfolio/status/2026010775270334739",
      summary: "An onchain app that rewards users in ETH for completing verified workouts, using AI to track activity and automate payouts.",
    },
    pitch: "The phone camera counts push-ups and squats with a vision model on 0G Private Computer (request IDs in every count); sponsors fund weekly challenges and pay the reps out automatically.",
    extra: "World Selfie Check makes one human equal one reward stream, so nobody farms rewards with ten phones.",
    stack: [
      { track: "0x5bi", role: "A consumer app where AI is the product and people come back daily; iAI sign-in bonus if users spend their own credits." },
      { track: "r9s3z", role: "Selfie Check as the minimum credential for claiming rewards; non-verified users can train without rewards." },
    ],
    why: [
      "OnlyGains.ai made ETHDenver 2026's top 10 and an honorable mention from the celebrity judges.",
      "0G has rewarded daily-habit consumer AI at ETHGlobal (0run won 0G AI product 1st; Happy Hour reached the finals).",
      "World's IDKit brief rewards choosing the minimum credential for a fair-access moment.",
    ],
    build: [
      "Short video frames sent to a 0G vision model; rep counts with request IDs.",
      "Weekly challenge contract funded by a sponsor; payouts per verified rep.",
      "IDKit Selfie Check before claiming.",
    ],
    demo: "Do ten squats on stage, watch the count tick with 0G request IDs, and claim the reward after a Selfie Check.",
    risks: ["Vision latency: sample frames, don't stream video."],
    check: { label: "verified workouts / move-to-earn", rx: "workout|push-?ups?|squats?|move[- ]to[- ]earn|fitness" },
    precedents: [
      { uuid: "420af", note: "0run: AI running coach on 0G; 0G AI product 1st." },
      { uuid: "v3o03", note: "Happy Hour: consumer app; 0G + finalist." },
    ],
  },
];
