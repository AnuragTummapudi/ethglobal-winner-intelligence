/**
 * Top 15 builds for ETHGlobal Mumbai 2026.
 *
 * Hand-written analysis grounded in the verified dataset:
 *  - `stack` lists exact Mumbai 2026 track UUIDs (official prizes page); amounts resolve from the DB.
 *  - `precedents` are verified past winners/finalists by ETHGlobal project UUID; their awards render from the DB.
 *  - `theme` is a regex run live over every verified project's own text to measure crowding.
 * Continuity-only tracks are excluded: these are Classic "from scratch" builds.
 */

export interface Idea {
  slug: string;
  name: string;
  oneLiner: string;
  pitch: string;
  stack: { track: string; role: string }[];
  why: string[];
  gap: string;
  build: string[];
  plan: { when: string; what: string }[];
  demo: string;
  checklist: string[];
  risks: string[];
  precedents: { uuid: string; note: string }[];
  theme: { label: string; rx: string };
  difficulty: "Medium" | "Hard" | "Very hard";
  local?: string;
}

export const IDEAS: Idea[] = [
  {
    slug: "hookscan",
    name: "Hookscan",
    oneLiner: "A risk registry for Uniswap v4 hooks: every new hook gets simulated, scored and published as an ENSv2 record before anyone swaps through it.",
    pitch:
      "v4 hooks run arbitrary code inside swaps, and a user has no way to tell a fee hook from a drainer. Hookscan watches for new hook deployments, decodes the permission bits in the hook address, replays a battery of swaps on a fork against a vanilla pool, and publishes a risk report. Wallets and frontends read the score from a name like `0xabc….hooks.eth` before routing.",
    stack: [
      { track: "8ya3w", role: "Tooling for the Uniswap ecosystem: hook analysis, a public registry and a reference integration in a swap UI." },
      { track: "k58en", role: "ENSv2 registry of hook subnames; Enhanced Access Control gives auditors a role that can only write the risk records." },
      { track: "w9szr", role: "CRE workflow: on a new-hook event, call the scanner API, then write the attestation onchain." },
    ],
    why: [
      "Measurement tools for the hook ecosystem reach the finals: TARE measured what hooks take from swaps and was an ETHOnline 2026 finalist plus a Uniswap winner.",
      "Publishing security verdicts onchain under ENS names has won twice: npmguard (finalist, ENS prize) and Aegis (ENS 1st, New York 2026, with Chainlink CRE in the loop).",
      "Zero verified projects in the dataset scan or score hook risk, while 67 verified 2026 projects mention Uniswap v4 or its hooks: the audience exists and the slot is empty.",
      "Uniswap + ENS is one of the most common prize pairs in the dataset (5 projects), and Uniswap's own brief invites ‘tooling or solutions built for the broader ecosystem’.",
    ],
    gap: "TARE measures fees after the fact for known hooks; Hookscan scores unknown hooks before the first swap and makes the verdict machine-readable for wallets.",
    build: [
      "Decoder: read the 14 permission flags encoded in the hook address bits (beforeSwap, beforeSwapReturnDelta, etc.) and flag dangerous combinations such as return-delta hooks.",
      "Fork simulator (Foundry, anvil fork): create the hooked pool and a vanilla twin, run 50 swap/LP scenarios, diff the token deltas; any unexplained delta raises the score.",
      "Report: JSON with flags, deltas, bytecode hash and scenario traces, pinned to IPFS; its hash goes onchain.",
      "ENSv2: a permissioned registry for hooks.<yourname>.eth; each hook gets a subname whose resolver holds `risk`, `report` and `codehash` text records. An auditor role (Enhanced Access Control) can edit only those records; revoking the role revokes the auditor.",
      "CRE workflow: trigger on PoolManager Initialize events with a non-zero hook, call the scanner HTTP API, write the attestation transaction. Simulating with the CRE CLI is enough for the prize.",
      "Consumer: a swap widget using the Uniswap API that shows the hook's score and blocks routes through high-risk hooks.",
    ],
    plan: [
      { when: "0–6h", what: "Permission-bit decoder + fork harness running two known hooks (a fee hook and a deliberately malicious one you write)." },
      { when: "6–16h", what: "Scenario battery, delta diffing, report JSON; ENSv2 registry with the auditor role on Sepolia." },
      { when: "16–26h", what: "CRE workflow simulated end to end; writes records for new deployments." },
      { when: "26–34h", what: "Swap widget with the score badge and route blocking; FEEDBACK.md and the feedback form." },
      { when: "34–36h", what: "Video: deploy a drainer hook live, watch it get flagged and blocked." },
    ],
    demo: "Deploy a hook that skims 2% via beforeSwapReturnDelta. Within a minute its ENS subname shows `risk: critical`, and the swap widget refuses the route while a safe hook passes.",
    checklist: [
      "Uniswap: public repo, FEEDBACK.md, the Uniswap developer feedback form with the FEEDBACK.md link, and a README pointing to exact contracts and lines.",
      "ENS: ENSv2 on mainnet or Sepolia and central to the product; live demo link; no hard-coded values.",
      "Chainlink: a CRE workflow integrating a chain with your external API; show the CLI simulation.",
    ],
    risks: [
      "False positives on legitimate dynamic-fee hooks: publish the scenario evidence, not just a score.",
      "The ENSv2 permissioned registry is new; budget time for its docs on day one.",
    ],
    precedents: [
      { uuid: "ozced", note: "TARE: replayable measurements of hook take; finalist." },
      { uuid: "aeihd", note: "npmguard: agents audit packages and publish verdicts onchain; finalist + ENS." },
      { uuid: "p4gj2", note: "Aegis: ENS-published skill verdicts reviewed in Chainlink CRE; ENS 1st." },
      { uuid: "4hnma", note: "OniBlock: AI-priced toxic-flow hook; Uniswap 3rd." },
      { uuid: "barha", note: "Otter: MEV-resilient AMM hook; Uniswap winner." },
    ],
    theme: { label: "hook security / risk scoring", rx: "malicious hook|hook (?:audit|risk|scan|security)|hook registry" },
    difficulty: "Hard",
  },
  {
    slug: "dabba",
    name: "Dabba",
    oneLiner: "A last-mile delivery robot that only hands over the tiffin when a verified human approves, logs every decision on 0G and charges gasless USDT on delivery.",
    pitch:
      "Mumbai's dabbawalas deliver 200,000 lunches a day with almost no errors. Dabba gives a robot the same discipline: 0G models decide at each checkpoint (route, obstacle, handoff), every decision lands in an episode log on 0G Storage, and the box only opens after the recipient passes a fresh World ID Agent Pass check. Failed or expired verification makes the robot keep the box and return, and the recipient pays the delivery fee in USDT on Whitechain without holding gas.",
    stack: [
      { track: "m16hn", role: "0G decides at checkpoints (vision + decision model), keeps the episode log, and has a safe-stop fallback." },
      { track: "yjusb", role: "Fresh human verification at the handoff is the protected action; the denied path keeps the box sealed." },
      { track: "z5agf", role: "Recipient pays in USDT with zero crypto steps; the merchant relayer covers gas." },
    ],
    why: [
      "Physical builds are over-represented in 2026 finals: 8 of 63 finalists shipped hardware or a physical device (Hands Unchained, LeekDIY wallet, Lean Silicon, Carte Bleue, PaintGlobal, Enconomy, ETH Arcade, maki).",
      "Hands Unchained (book and drive a robot arm) was a Lisbon 2026 finalist and won both 0G and World, the exact pairing proposed here.",
      "pinch (robots post bounties for human teleoperators) took World's 1st place in New York 2026.",
      "No verified project has built a delivery robot, and 0G's Physical AI track is new for Mumbai, so no team has a template to copy.",
    ],
    gap: "Hands Unchained puts a human in the robot's seat; Dabba uses the human as the authorization gate for an autonomous robot's single irreversible action.",
    build: [
      "Robot: zerobot's mock robot (0G's open-source robot SDK, which runs with no hardware) or a PyBullet/MuJoCo rover.",
      "Checkpoints: at the junction choice, obstacle and handoff steps, send the camera frame + state to a 0G PC vision/decision model; keep the request ID for each decision.",
      "Episode log: append {checkpoint, frame hash, model, request id, decision} to 0G Storage.",
      "Safe stop: if 0G times out, the robot stops and holds position. It never fakes a decision, which the brief says disqualifies.",
      "Handoff: the recipient scans a QR on the box, completes World ID Agent Pass, and your backend validates the result before the lid servo/sim actuator opens. Expired or cancelled verification sends the robot back.",
      "Payment: a Whitechain Sepolia contract escrows the fee; the recipient signs a gasless USDT authorization (check whether test USDT supports permit/EIP-3009; otherwise use a sponsored smart account) and your relayer submits it.",
    ],
    plan: [
      { when: "0–6h", what: "Simulated rover + route, 0G PC call at one checkpoint with request IDs." },
      { when: "6–14h", what: "Episode log to 0G Storage, safe-stop, two more checkpoints." },
      { when: "14–22h", what: "Agent Pass handoff with backend validation and a denied path." },
      { when: "22–30h", what: "Whitechain contract + relayer + USDT payment; explorer link in README." },
      { when: "30–36h", what: "Replayable episode viewer; record both the approved and the denied delivery." },
    ],
    demo: "Two deliveries back to back: one recipient verifies and the box opens, with the USDT fee landing on the explorer; a second recipient's verification expires, and the robot turns around. The episode log shows each 0G decision with its request ID.",
    checklist: [
      "0G: a 0G call inside the decision loop, an episode log on 0G Storage with request ids, a replayable simulation (or live hardware at the 0G booth), and a non-faking safe-stop.",
      "World: official Agent Pass, the full journey, a denied/expired path, backend validation, an integration debrief.",
      "Whitechain: contracts verified on Whitechain Sepolia (1874), a USDT payment in the main flow, a README line on why onchain settlement, steady commits, a 2–4 minute video showing each party, WHITECHAIN_FEEDBACK.md.",
    ],
    risks: [
      "Three heavy rule sets. If time runs short, drop Whitechain and keep the 0G + World core, which is the proven pairing.",
      "The test USDT may not support gasless authorizations; check on hour one.",
    ],
    precedents: [
      { uuid: "6kdf3", note: "Hands Unchained: robot arm booking; finalist + 0G + World." },
      { uuid: "fvnm7", note: "pinch: robots post bounties for human operators; World 1st." },
      { uuid: "5qssg", note: "LeekDIY hardware wallet: physical device finalist." },
      { uuid: "ftuuc", note: "Carte Bleue: card-reader wallet recovery; finalist." },
      { uuid: "5hxbp", note: "DIVE: 0G + World + Hedera triple winner and finalist." },
    ],
    theme: { label: "delivery / logistics robots", rx: "delivery robot|last[- ]mile|dabba|courier robot|rover" },
    difficulty: "Very hard",
    local: "Built around the dabbawala story; a tiffin box makes a strong live prop.",
  },
  {
    slug: "oddsvm",
    name: "OddsVM",
    oneLiner: "LMSR pricing as a custom SwapVM instruction, so one Aqua balance can make markets on dozens of cricket prediction markets at once.",
    pitch:
      "Prediction-market liquidity is fragmented: every market needs its own pool. OddsVM writes the logarithmic market scoring rule as a SwapVM opcode, so a single Aqua position quotes every outcome token from one shared balance. Resolved markets settle through a Chainlink CRE workflow reading a sports API, and outcome tokens exit to USDC through a Uniswap v4 pool whose hook freezes trading the moment a market resolves.",
    stack: [
      { track: "ofssk", role: "Custom SwapVM instruction (scored higher by 1inch) implementing LMSR over a shared Aqua balance." },
      { track: "8ya3w", role: "A v4 hook that halts swaps of an outcome token after resolution and routes exits to USDC." },
      { track: "w9szr", role: "CRE workflow pulls the match result from a sports API and settles onchain." },
    ],
    why: [
      "Prediction markets are the most finalist-skewed theme among detected technologies: 2.2× more common among finalists than among other verified winners (Cumulant, LYNX, OddsFlow, Canary, Blip Market, PulsePlay).",
      "OddsFlow ('bet on many prediction markets with one balance') took 1inch's 1st place in Tokyo 2026 and reached the finals: shared-balance market making is exactly what Aqua judges reward.",
      "1inch + Uniswap is a proven co-win pair (VexiHakari and Lotus won both), and 1inch's brief explicitly scores SwapVM opcode work higher.",
      "PulsePlay (LMSR micro-markets) was a HackMoney 2026 finalist, so the pricing model itself is judge-legible.",
    ],
    gap: "OddsFlow nets one balance across markets at the account level; OddsVM moves the pricing curve into the VM, so any Aqua maker can reuse it.",
    build: [
      "SwapVM: fork the official repo, add an LMSR instruction (cost function C(q)=b·ln Σ e^{q_i/b}, fixed-point exp/ln), and redeploy the modified SwapVM, which the rules allow.",
      "Aqua app: a maker ships one position whose strategy calls the LMSR instruction per market id; liquidity parameter b is set per market.",
      "Markets: ERC-1155 or ERC-20 outcome tokens for 5–10 live IPL/Test-match questions.",
      "CRE workflow: fetch the result from a cricket API, sign and call resolve(market, outcome).",
      "Uniswap v4: an outcome/USDC pool with a hook that reads the resolution state and blocks swaps after resolution, preventing post-result sniping.",
      "Tests: Foundry tests showing onchain token transfers on a fork (the rules accept local forks).",
    ],
    plan: [
      { when: "0–8h", what: "LMSR instruction with fixed-point math and Foundry tests against a reference implementation." },
      { when: "8–16h", what: "Aqua position quoting 3 markets from one balance; fork demo of trades." },
      { when: "16–24h", what: "CRE resolution workflow (simulated) + resolve path." },
      { when: "24–32h", what: "v4 exit pool + freeze hook; simple trading UI." },
      { when: "32–36h", what: "README with math, gas numbers, FEEDBACK.md; record the demo." },
    ],
    demo: "Trade three match markets against one maker balance, watch prices move on the LMSR curve, resolve one market through CRE, and show the v4 hook rejecting a post-result swap.",
    checklist: [
      "1inch: official Aqua/SwapVM contracts (a modified SwapVM redeploy is allowed), onchain token transfers in the demo, a real commit history with no single final-day commit.",
      "Uniswap: public repo, FEEDBACK.md and the feedback form, README pointing to the hook lines.",
      "Chainlink: CRE workflow connecting the chain and the sports API, with a CLI simulation.",
    ],
    risks: [
      "Fixed-point exp/ln inside an opcode is the hard part; port a known library (e.g. PRBMath-style) instead of writing your own.",
      "Prediction markets on real sports may raise legal questions in demos; frame them as testnet research markets.",
    ],
    precedents: [
      { uuid: "fwsnb", note: "OddsFlow: many markets, one balance; 1inch 1st + finalist." },
      { uuid: "j9e7x", note: "PulsePlay: LMSR micro-markets; finalist." },
      { uuid: "xfzya", note: "Cumulant: structured products on prediction markets; Arc + finalist." },
      { uuid: "kh3h7", note: "Canary: insurance priced by prediction markets; Chainlink + finalist." },
      { uuid: "y7trp", note: "VexiHakari: Aqua options + v4 TWAP guard; 1inch + Uniswap." },
    ],
    theme: { label: "prediction markets", rx: "prediction market" },
    difficulty: "Hard",
    local: "IPL and Test-match questions give Mumbai judges an instant reason to care.",
  },
  {
    slug: "ghost-swap",
    name: "Ghost Swap",
    oneLiner: "A Uniswap frontend whose every read goes through Anon-RPC, with a live meter showing what a normal RPC provider would have learned about you.",
    pitch:
      "Every time you open a swap UI, your RPC provider learns your address, balances and what you are about to trade. Ghost Swap forks a Uniswap interface, routes 100% of reads (balances, quotes via the on-chain Quoter, pool state, ENS lookups) through Anon-RPC, and replaces API calls that leak intent with on-chain equivalents. A side panel replays the same session through a logging RPC so users see the leak they avoided.",
    stack: [
      { track: "sa1mi", role: "An app that routes its RPC reads through Anon-RPC by default; judged on how much traffic goes through it." },
      { track: "8ya3w", role: "A privacy-preserving Uniswap frontend that uses on-chain quoting and v4 pools." },
    ],
    why: [
      "The dataset contains zero verified projects built on private RPC reads: the only EF track with no prior art at all.",
      "EF's judging is explicit and measurable: ‘how much of the app's traffic goes through Anon-RPC’. A leak meter turns that into a number on screen.",
      "Privacy-on-Uniswap projects already place: Pampalo Private Swap won a Uniswap prize, and GrimSwap (ZK privacy DEX on v4) was a HackMoney 2026 finalist.",
      "EF lists ‘fork of an existing dApp’ as an idea it wants; a fork is also the fastest path to a working demo.",
    ],
    gap: "Pampalo and GrimSwap hide who pays whom onchain; Ghost Swap hides who is looking before any transaction exists, a different layer nobody has covered.",
    build: [
      "Fork a minimal Uniswap swap UI (or build one on the v4 SDK) and replace its transport with the Anon-RPC browser harness.",
      "Quotes from the on-chain V4Quoter via eth_call instead of a hosted quote API; document any traffic you intentionally keep direct and why (EF says stated trade-offs are fine).",
      "Leak meter: run the same calls through a local logging proxy and show the reconstructed profile (address, tokens checked, trade size).",
      "Traffic dashboard: % of requests through Anon-RPC, latency cost, cache hits.",
      "Optional: a portfolio view, also on EF's idea list, reusing the same transport.",
    ],
    plan: [
      { when: "0–6h", what: "Anon-RPC harness wired into a bare swap page; read balances privately." },
      { when: "6–16h", what: "On-chain quoting, swap execution on a fork or testnet, v4 pool support." },
      { when: "16–26h", what: "Logging proxy + leak meter + traffic dashboard." },
      { when: "26–34h", what: "Polish UX so latency stays acceptable; FEEDBACK.md." },
      { when: "34–36h", what: "Demo video with the two sessions side by side." },
    ],
    demo: "Split screen: the stock flow leaks ‘0x… holds 3.2 ETH and is about to swap 2 ETH to USDC’ to the provider, while Ghost Swap's provider log shows only unlinkable requests, with 100% of reads through Anon-RPC.",
    checklist: [
      "EF: the app routes RPC reads through Anon-RPC by default; only one EF prize per project.",
      "Uniswap: public repo, FEEDBACK.md + feedback form, README pointing to the integration lines.",
    ],
    risks: [
      "Anon-RPC latency can make quotes feel slow; batch calls and cache pool state.",
      "Submitting the swap itself still reveals the trade; say so in the README (sends belong to the separate alt-mempool prize).",
    ],
    precedents: [
      { uuid: "2g5bs", note: "Pampalo Private Swap: private swaps on public Uniswap liquidity; Uniswap prize." },
      { uuid: "ntdmp", note: "GrimSwap: ZK privacy DEX on v4; finalist." },
      { uuid: "yvjdh", note: "Better Wallet: airgapped wallet; Uniswap stack prize." },
      { uuid: "o1e71", note: "UNSU: wallet that works in any browser, no accounts; finalist + ENS." },
    ],
    theme: { label: "private RPC reads / metadata leakage", rx: "anon-?rpc|private (?:rpc|reads)|metadata leak|rpc provider (?:sees|learns|logs)" },
    difficulty: "Medium",
  },
  {
    slug: "nominee",
    name: "Nominee",
    oneLiner: "The crypto version of a bank nominee: heirs hold ENSv2 subnames with time-locked rights, and an executor agent can act only after verified humans approve.",
    pitch:
      "Every Indian bank account has a nominee; crypto wallets have nothing. Nominee gives each heir an ENSv2 subname under the owner's name whose permissions unlock in stages. The owner proves they are alive with a fresh World ID Agent Pass check every 30 days; a Chainlink CRE workflow watches for missed check-ins and onchain inactivity; and an executor agent can only distribute after each heir passes their own verification.",
    stack: [
      { track: "k58en", role: "ENSv2 subnames per heir with Enhanced Access Control roles that unlock over time; revocable by the owner." },
      { track: "yjusb", role: "Liveness check-ins and heir claims are human-verified; expired or denied checks change what the agent may do." },
      { track: "w9szr", role: "CRE workflow combining onchain inactivity with an off-chain ping (email/HTTP) to start the grace period." },
    ],
    why: [
      "Inheritance and recovery had the highest finalist rate of the themes we measured: 3 of 8 such projects were finalists.",
      "Herit (inheritance with ENSv2 subnames + World ID) won ENS's ENSv2 1st place at ETHOnline 2026, so ENS judges already reward this use of v2 permissions.",
      "ENS + World is the single most frequent prize pair in the dataset (7 projects).",
      "Recovery UX reaches the finals even without sponsor prizes: Carte Bleue (recover a wallet with a bank card) was a Lisbon finalist.",
    ],
    gap: "Herit grants access when the owner dies; Nominee adds staged rights, an executor agent bounded by human approvals, and India's nominee/percentage-split mental model.",
    build: [
      "ENSv2: owner.eth issues heir subnames via a permissioned registry; heir roles (view, claim share, execute) are EAC roles granted by a timelock contract.",
      "Check-ins: every 30 days the owner completes Agent Pass; the backend validates and records a heartbeat onchain.",
      "CRE workflow: daily job reads heartbeat age + wallet activity + an email-ack API; past the threshold it starts a 14-day grace period.",
      "Executor agent: prepares the distribution (percentages per heir, multi-asset); each heir must pass Agent Pass to claim; a denied check leaves the share locked.",
      "Dashboard for the owner and heirs; Sepolia deployment with a live demo URL.",
    ],
    plan: [
      { when: "0–8h", what: "ENSv2 permissioned registry + heir subnames + role grants on Sepolia." },
      { when: "8–16h", what: "Heartbeat contract + Agent Pass check-in with backend validation." },
      { when: "16–24h", what: "CRE inactivity workflow (simulated) + grace-period state machine." },
      { when: "24–32h", what: "Executor agent + heir claim flow with the denied path." },
      { when: "32–36h", what: "Time-travel demo (fast-forwarded timestamps) and video." },
    ],
    demo: "Fast-forward 45 days: CRE detects the missed check-in, the grace period ends, the executor proposes the split, heir A verifies and receives 60%, and heir B's expired verification leaves 40% locked.",
    checklist: [
      "ENS: ENSv2 central, mainnet or Sepolia, live demo, open source, no hard-coded values.",
      "World: Agent Pass full journey + denied path + backend validation + debrief.",
      "Chainlink: CRE workflow connecting the chain to off-chain signals, with a simulation.",
    ],
    risks: [
      "Close to Herit: open the pitch by naming it and showing the three things you added.",
      "Inheritance has legal weight; position it as a technical demo, not legal advice.",
    ],
    precedents: [
      { uuid: "i56y4", note: "Herit: ENSv2 inheritance + World ID; ENSv2 1st." },
      { uuid: "c53bp", note: "Dead Men Tell Tales: funded dead-man switch; Hedera prize." },
      { uuid: "ftuuc", note: "Carte Bleue: wallet recovery with bank cards; finalist." },
      { uuid: "34544", note: "ENSignv2: recover by name; ENS continuity prize." },
    ],
    theme: { label: "inheritance / recovery", rx: "inheritance|social recovery|dead.?man|wallet recovery|\\bheirs?\\b" },
    difficulty: "Medium",
    local: "Uses the nominee concept every Indian bank customer already knows.",
  },
  {
    slug: "kal",
    name: "Kal",
    oneLiner: "Speak 60 seconds about your day in any Indian language; tomorrow morning it is a four-panel comic your friends can see for 24 hours.",
    pitch:
      "Kal (Hindi for both yesterday and tomorrow) is a daily creative habit. A voice note is transcribed by Whisper on 0G Private Computer, turned into a panel script, and rendered by an image model. Panels live on Swarm, and each day's story is an Arkiv entity that expires after 24 hours for friends but stays for the owner. Sign in with 0G to spend your own iAI daily credits; free generations are limited to verified unique humans.",
    stack: [
      { track: "0x5bi", role: "Consumer app where AI is the product: speech, text and image models in the main flow, with request IDs; iAI sign-in bonus." },
      { track: "pu312", role: "Stories, follows and reactions as Arkiv entities with owner wallets and expirations users see. The Swarm bonus (hv3iz) shares this pick." },
      { track: "r9s3z", role: "Selfie Check gates the free daily quota, a fair-access trust moment with a stated minimum credential." },
    ],
    why: [
      "AI image/video/voice generation is nearly untouched: about a dozen verified projects in two years and no AI comic app.",
      "0G rewarded consumer AI products at Lisbon 2026: 0run (an AI running coach) won 1st and Happy Hour reached the finals, both with daily-use loops.",
      "Arkiv's expiring entities are the product here (24-hour stories), which answers its ‘does each Arkiv feature change something users see’ criterion directly.",
      "Arkiv and the Swarm bonus count as one partner pick, so three picks reach four prizes.",
    ],
    gap: "0run and Happy Hour are utility apps; Kal is a creative habit with social expiry, the ‘come back tomorrow’ loop 0G's brief asks for.",
    build: [
      "0G PC (OpenAI-compatible API): whisper-large-v3 for speech, an LLM for the four-panel script, seedream/z-image for panels; store request IDs per story.",
      "iAI: ‘Sign in with 0G’ so users spend their own daily credits; show the balance dropping (the bonus criterion).",
      "Swarm: upload panels via a Bee node or gateway with a postage batch; never put an encrypted reference in a public entity.",
      "Arkiv: entities story{owner, day, swarmRef, lang, expiresAt}, follow{a,b}, reaction{story, emoji}; feeds query by follow + unexpired.",
      "World IDKit Selfie Check before the free quota; the alternative path for non-verified users is credits only.",
      "Mobile-first PWA; README with /arkiv/*.md and /arkiv/swarm.md.",
    ],
    plan: [
      { when: "0–6h", what: "Voice → transcript → script → one panel via 0G PC, with request IDs." },
      { when: "6–14h", what: "Four-panel layout, Swarm uploads, Arkiv story entities with expiry." },
      { when: "14–22h", what: "Friends feed, follows, reactions; iAI sign-in and credit display." },
      { when: "22–30h", what: "IDKit Selfie Check gate + alternative path; the four /arkiv files." },
      { when: "30–36h", what: "Seed a week of real stories; record the video." },
    ],
    demo: "Record a Marathi voice note on stage, show the comic render, show a friend's feed with yesterday's story counting down to expiry, and show the user's 0G credits decreasing.",
    checklist: [
      "0G: inference on 0G PC in the main flow with request IDs, a tryable app, one sentence on what breaks without 0G; for the bonus, a user signs in with 0G and their credits go down.",
      "Arkiv: from scratch; writes to the current testnet; README with wallet addresses + a runnable query; /arkiv/schema.md, friction.md, reach.md, why-arkiv.md, how-you-use-arkiv.md; /arkiv/swarm.md for the bonus.",
      "World: IDKit with server-side verification, the stated minimum credential and an alternative path, plus a debrief.",
    ],
    risks: [
      "Generation latency; pre-render while the user records.",
      "Content moderation for generated images; add a simple filter and say so.",
    ],
    precedents: [
      { uuid: "420af", note: "0run: AI coach you own on 0G; 0G AI product 1st." },
      { uuid: "v3o03", note: "Happy Hour: local consumer app; 0G prize + finalist." },
      { uuid: "6kdf3", note: "Hands Unchained: 0G + World consumer experience; finalist." },
    ],
    theme: { label: "AI image / video / voice generation", rx: "image generation|video generation|text-to-speech|comic|manga|generative (?:art|image)" },
    difficulty: "Medium",
    local: "Indian-language voice input; each day's comic renders in the speaker's language.",
  },
  {
    slug: "proof-of-trader",
    name: "Proof-of-Trader",
    oneLiner: "Copy trading where every leader is a verified unique human, every leader is an ENS name, and every copied order runs as a Flash advanced order with the follower's own limits.",
    pitch:
      "Trading leaderboards are farmed by bots and sybil accounts. Proof-of-Trader lets anyone lead only after a Proof of Human check, gives each leader a revocable ENSv2 subname where the platform writes verified performance, and copies their trades to followers as Definitive Flash limit/TWAP/bracket orders sized by each follower's caps. A per-trade fee routed through Flash pays leaders from day one.",
    stack: [
      { track: "q1fis", role: "Social trading app on Flash advanced orders with onchain execution." },
      { track: "r9s3z", role: "Proof of Human is the minimum credential for ‘one human, one leaderboard slot’." },
      { track: "k58en", role: "Leader identity as ENSv2 subnames; the platform role writes only performance records; revocation on cheating." },
    ],
    why: [
      "Accountability for traders already reached the finals: KOLlateral (verifiable record for crypto influencers) was a Lisbon finalist with 0G + Uniswap prizes.",
      "Social/competitive trading places: Défi (1v1 trading competition) was a Cannes finalist; Tap Tap Revolution won ENS.",
      "Definitive has never sponsored a crawled event, so no team has a winning template, and its brief lists copy trading first.",
      "World's IDKit brief rewards choosing the minimum credential for a real trust moment; sybil-free leaderboards are a clean example.",
    ],
    gap: "KOLlateral scores influencers' calls; Proof-of-Trader turns a verified human's trades into executable orders for followers, with revenue built in.",
    build: [
      "Leader onboarding: IDKit Proof of Human, verified server-side; issue leader.copy.eth via an ENSv2 permissioned registry.",
      "Order capture: leaders place orders through your UI, which calls the Flash orders endpoint (limit, TWAP, bracket).",
      "Copy engine: for each follower, scale size by their cap and place mirrored Flash orders; attach the integrator fee.",
      "Performance: realized PnL written as ENS text records by a platform role; leaderboard reads from ENS.",
      "Share cards for X; the demo video must be posted on X tagging @DefinitiveFi and on Discord.",
    ],
    plan: [
      { when: "0–6h", what: "Flash API key, quote and limit order end to end on a small balance." },
      { when: "6–14h", what: "Copy engine with follower caps; TWAP and bracket support." },
      { when: "14–22h", what: "IDKit onboarding + ENSv2 leader subnames + performance records." },
      { when: "22–30h", what: "Leaderboard, share cards, fee routing." },
      { when: "30–36h", what: "Live demo with two followers; post the video on X and Discord." },
    ],
    demo: "A verified leader places a bracket order; two followers with different caps receive scaled Flash orders that execute onchain; a bot account fails IDKit and cannot appear on the board.",
    checklist: [
      "Definitive: a working trading flow on Flash advanced orders, onchain execution in the final demo, a demo video posted on Discord and X tagging @DefinitiveFi.",
      "World: IDKit with server-side verification, the minimum-credential rationale, a successful and an alternative path, a debrief.",
      "ENS: ENSv2 central, live demo, open source.",
    ],
    risks: [
      "Real-money execution: use small amounts and say so; mainnet orders may be required for onchain execution.",
      "Copying latency moves prices; prefer limit/TWAP over market orders for followers.",
    ],
    precedents: [
      { uuid: "ho1d1", note: "KOLlateral: accountability layer for influencers; finalist + 0G + Uniswap." },
      { uuid: "e9zii", note: "Défi: 1v1 live trading competition; finalist." },
      { uuid: "fnvdt", note: "Tap Tap Revolution: head-to-head price battles; ENS." },
      { uuid: "z7pr3", note: "Peregrine: signal-to-trade flows; Uniswap 2nd." },
      { uuid: "m9qz5", note: "Stream Vaults: DCA agent bounded by flow; Uniswap 2nd." },
    ],
    theme: { label: "copy / social trading", rx: "copy[- ]trad|social trading|trading leaderboard|follow (?:a )?trader" },
    difficulty: "Medium",
  },
  {
    slug: "chai",
    name: "Chai Checkout",
    oneLiner: "A UPI-style QR standee for USDT: a merchant gets an ENS name and a drop-in widget, customers pay without gas, refunds take one click.",
    pitch:
      "India's UPI made QR payments universal because the merchant side is a sticker and the customer side is one tap. Chai Checkout does that for USDT on Whitechain: a 20-line widget or a printed QR, an ENSv2 subname like `chaiwala.pay.eth` issued by the platform, gasless payment for the customer, webhooks for the merchant's app, one-click refunds and an accountant-ready export.",
    stack: [
      { track: "xbmba", role: "Drop-in checkout + payment links + refunds + export; both merchant and customer views." },
      { track: "z5agf", role: "Customer pays with zero crypto steps; the merchant relayer covers gas with drain protection. Ask Whitechain whether one project can place in both Operate and Scale." },
      { track: "k58en", role: "A platform-run ENSv2 registry issuing revocable, expiring merchant subnames." },
    ],
    why: [
      "Merchant checkout has a 27% finalist rate in the data (10 finalists across 37 projects); AutoPay ('Stripe for crypto subscriptions') was a HackMoney 2026 finalist.",
      "AnyAsset Checkout (any asset to merchant USDC) won Arc's 2nd place, and Access0x1 (gas-free commerce) won ENS.",
      "Only 5 verified projects in two years mention UPI, India or remittance: the Mumbai angle is open.",
      "Whitechain has no prior ETHGlobal winners and very specific rules, which favours a team that follows them line by line.",
    ],
    gap: "AnyAsset and Access0x1 settle payments; Chai covers the merchant's full day (QR standee, refunds, export), which Whitechain's brief asks for explicitly.",
    build: [
      "Whitechain Sepolia (chain 1874): Checkout contract with order ids, refunds, partial refunds and events; verified on the explorer.",
      "Gasless: customer signs a USDT authorization; check permit/EIP-3009 support on the test USDT at 0xcedf…55a7, otherwise use sponsored smart accounts. Relayer with per-merchant gas budgets and rate limits.",
      "Widget: `<script src=…> chai.mount({ merchant: 'chaiwala.pay.eth', amount })`; a demo shop integrates it in about 20 lines.",
      "ENSv2: pay.<yours>.eth permissioned registry; merchant subnames expire if unpaid and are revocable for fraud.",
      "Merchant dashboard: webhooks, refunds, CSV export with GST-style fields (invoice no., tax).",
    ],
    plan: [
      { when: "0–8h", what: "Checkout contract + USDT payment on Whitechain Sepolia; explorer link in README." },
      { when: "8–16h", what: "Relayer + gasless authorization + drain protection." },
      { when: "16–24h", what: "Widget + demo shop + webhooks; ENSv2 merchant names." },
      { when: "24–32h", what: "Refunds, export, QR standee page; WHITECHAIN_FEEDBACK.md." },
      { when: "32–36h", what: "2–4 minute video showing merchant and customer." },
    ],
    demo: "Scan a printed QR at the table, pay 50 USDT with no gas and no wallet prompt, see the order webhook hit the shop, then issue a partial refund the customer can verify on the explorer.",
    checklist: [
      "Whitechain: verified contracts on 1874, a USDT payment (not a self-minted token) in the main flow, a README line on why onchain settlement, steady commits, a 2–4 minute video with each party, WHITECHAIN_FEEDBACK.md; Scale also needs zero crypto steps and an explanation of relayer funding.",
      "ENS: ENSv2 central, live demo, open source.",
    ],
    risks: [
      "Whitechain says a plain transfer button won't place: refunds, webhooks and the widget are the product.",
      "Placing in two Whitechain tracks with one project may not be allowed; confirm at the booth and pick one if needed.",
    ],
    precedents: [
      { uuid: "8h457", note: "AnyAsset Checkout: any EVM asset to merchant USDC; Arc 2nd." },
      { uuid: "n8ot7", note: "AutoPay: Stripe for crypto subscriptions; finalist." },
      { uuid: "kwa4b", note: "Access0x1: gas-free commerce for any business; ENS." },
      { uuid: "qmgg5", note: "Takarabako: leftover travel cash into dollar savings; 1inch + finalist." },
    ],
    theme: { label: "merchant checkout", rx: "checkout|point of sale|\\bpos\\b|merchant" },
    difficulty: "Medium",
    local: "UPI-style QR standees are already familiar to every Mumbai shop.",
  },
  {
    slug: "sona",
    name: "Sona",
    oneLiner: "Wedding gold for the onchain era: KYC-gated gold tokens issued on Hedera, moved by CCIP, and usable as collateral in allowlisted Uniswap v4 pools.",
    pitch:
      "Indian households hold gold for weddings and emergencies, but gold is illiquid. Sona issues a reserve-backed gold token with Hedera's Stablecoin Studio (reserve updates, freeze, KYC), moves it to an EVM chain with Chainlink CCIP, and lets holders borrow or swap only in Uniswap v4 pools whose hook enforces the issuer's allowlist.",
    stack: [
      { track: "8b1iq", role: "Issue and manage a reserve-backed asset with Hedera Studios, with at least one lifecycle operation (reserve update or freeze)." },
      { track: "wmn3c", role: "CCIP inside the token contracts carries the restricted token cross-chain, a real state change." },
      { track: "8ya3w", role: "A v4 hook enforcing the issuer allowlist on every swap and LP action." },
    ],
    why: [
      "Restricted-asset liquidity on v4 wins Uniswap prizes: Bailiff (keepers liquidate restricted RWA loans via v4) took 2nd in Tokyo 2026; ClosingBell-Hook priced tokenized stocks.",
      "Hedera tokenization winners are concrete instruments: Facture, Rialto, NameGate, Wafer, Folio.",
      "Takarabako (travel cash into dollar savings) reached the Tokyo finals with a household-savings story; Sona applies that framing to gold.",
      "No CCIP 2.0 winner exists in the dataset yet; 2025 CCIP/CCT winners are the nearest references.",
    ],
    gap: "Bailiff keeps restricted assets on one chain; Sona proves the restriction survives a CCIP hop and still holds inside a v4 pool.",
    build: [
      "Hedera testnet: Stablecoin Studio for issuance with reserve and freeze; add a scheduled reserve update.",
      "Pricing: an XAU/USD feed for NAV if available on the target network; label any mocked feed in the demo.",
      "CCIP: a token pool contract carrying the token from Hedera to an EVM testnet (check the CCIP directory for a Hedera testnet lane on hour one; otherwise bridge between two EVM testnets and keep Hedera for issuance).",
      "Uniswap v4: GOLD/USDC pool with a beforeSwap/beforeAddLiquidity hook reading the issuer allowlist.",
      "UI: buy, bridge and borrow/swap, with a KYC-pass and a non-KYC wallet side by side.",
    ],
    plan: [
      { when: "0–8h", what: "Stablecoin Studio issuance, reserve update, freeze on Hedera testnet." },
      { when: "8–18h", what: "CCIP lane check + token pool + cross-chain transfer." },
      { when: "18–28h", what: "v4 allowlist hook + pool; tests." },
      { when: "28–36h", what: "UI, HashScan + CCIP explorer links, 5-minute video, FEEDBACK.md." },
    ],
    demo: "Mint 10 g, run a reserve update, bridge 2 g via CCIP (explorer link), swap in the v4 pool from a KYC'd wallet, and show the non-KYC wallet's swap reverting in the hook.",
    checklist: [
      "Hedera: ATS or Stablecoin Studio, deployed and demoed on testnet, a public repo with contracts verified on HashScan where applicable, a video of 5 minutes or less covering issuance, configuration and a lifecycle operation.",
      "Chainlink: CCIP used inside contracts to change state (reading data feeds alone does not count).",
      "Uniswap: public repo, FEEDBACK.md + feedback form.",
    ],
    risks: [
      "Three heavy integrations with a cross-chain dependency is the riskiest stack here; build the Hedera and v4 halves first, then add CCIP.",
      "CCIP lane availability for Hedera testnet must be verified before committing.",
    ],
    precedents: [
      { uuid: "368x0", note: "Bailiff: restricted-RWA liquidations via v4; Uniswap 2nd." },
      { uuid: "2q87o", note: "ClosingBell-Hook: market-calendar fees for tokenized stocks; Uniswap." },
      { uuid: "psod2", note: "Rialto: oracle-free lending for tokenized securities; Hedera." },
      { uuid: "63d0m", note: "NameGate: tokenized bond with ENSv2 KYC roles; Hedera." },
      { uuid: "qmgg5", note: "Takarabako: household savings framing; 1inch + finalist." },
    ],
    theme: { label: "tokenized gold / commodities", rx: "\\bgold\\b|commodit|bullion" },
    difficulty: "Very hard",
    local: "Wedding gold is a story every Indian judge recognises.",
  },
  {
    slug: "bhasha402",
    name: "Bhasha402",
    oneLiner: "Pay-per-second Indian-language speech and translation for AI agents, settled over x402 on Hedera, with human approval above a spend limit.",
    pitch:
      "Agents serving India need speech-to-text and translation across 22 scheduled languages, and nobody wants a monthly plan for an agent. Bhasha402 exposes x402-protected endpoints priced per second of audio. Client agents discover the price, pay in HBAR or USDC on Hedera with no human in the loop, and log every spend to an HCS topic. Anything above a budget triggers a World ID Agent Pass approval on the owner's phone.",
    stack: [
      { track: "9rn7y", role: "x402 endpoints that settle on Hedera, plus a client agent that pays end to end with no human approval under its budget." },
      { track: "yjusb", role: "Spend above the limit needs a fresh human approval; the denied path blocks the purchase." },
    ],
    why: [
      "x402 is the second most finalist-skewed technology in the data (1.9×): Glassbox402, router402 and OnchainRouter were all 2026 finalists.",
      "Hedera's brief lists ‘regional-language speech-to-text, priced per request’ as an idea, and spending controls + HCS audit logs as extra points.",
      "World + Hedera is a proven pair: AgentGate (x402 gateway on Hedera with World Agent Kit) won World 1st at Cannes 2026.",
      "x402 is crowded (73 projects in 2026), so the niche (Indic audio, per-second metering) is what separates it.",
    ],
    gap: "AgentGate and Turnstile sell generic API calls; Bhasha402 meters a continuous resource (audio seconds) and targets a language market no winner has served.",
    build: [
      "Service: an x402 merchant middleware in front of a speech pipeline (Whisper-class model, or 0G PC's whisper-large-v3) with per-second quotes.",
      "Settlement: a facilitator from the Hedera docs (official x402, Ax402 or Blocky402), paying in HBAR or HTS USDC.",
      "Client agent: discovers the price, compares two providers, pays, retries on 402; budget + per-merchant limits.",
      "Audit: an HCS topic receiving one message per payment (tx id, seconds, language).",
      "Approval: above the threshold the agent requests an Agent Pass verification; the backend validates before paying.",
    ],
    plan: [
      { when: "0–8h", what: "x402 endpoint settling one HBAR payment on testnet; tx id in README." },
      { when: "8–16h", what: "Speech pipeline with per-second pricing; two languages working." },
      { when: "16–24h", what: "Client agent with budget, comparison, HCS audit log." },
      { when: "24–32h", what: "Agent Pass approval above threshold + denied path." },
      { when: "32–36h", what: "Video of 5 minutes or less with HashScan links." },
    ],
    demo: "An agent transcribes a Tamil and a Hindi clip, paying per second (HashScan links appear live); a 10-minute file exceeds the budget, the owner gets an Agent Pass prompt, denies it, and the job stops.",
    checklist: [
      "Hedera: an x402 endpoint settling on Hedera via a listed or self-run facilitator; an agent completing a paid request with no human; a README with the payment flow and a settled transaction id; a video of 5 minutes or less with HashScan.",
      "World: Agent Pass full journey, denied path, backend validation, debrief.",
    ],
    risks: [
      "Crowded theme: lead the pitch with the language market and metering, not with x402.",
      "Model quality for low-resource languages; demo the strongest two.",
    ],
    precedents: [
      { uuid: "scs65", note: "AgentGate: x402 on Hedera + World Agent Kit; World 1st." },
      { uuid: "qyepd", note: "Glassbox402: analytics for x402 APIs; Hedera + finalist." },
      { uuid: "b717q", note: "router402: pay-per-use LLM routing over x402; finalist." },
      { uuid: "ovks1", note: "Turnstile: pay-per-call analysis for agents; Hedera." },
      { uuid: "r11zz", note: "AutoVoyage: agent pays per query in HBAR via x402; Hedera." },
    ],
    theme: { label: "x402 pay-per-call", rx: "\\bx402\\b" },
    difficulty: "Medium",
    local: "A product for India's 22 scheduled languages.",
  },
  {
    slug: "frame-wallet",
    name: "Frame Wallet",
    oneLiner: "A post-quantum smart wallet that only works because of EIP-8141 frame transactions, with its public key published on ENSv2.",
    pitch:
      "Post-quantum signatures cost far more gas to verify than the 100k-gas verification budget the public mempool allows, so a PQ wallet cannot exist on today's rails. Frame Wallet verifies a hash-based or lattice signature in a frame transaction admitted through the alternative mempool, and adds a daily-quota ERC-20 paymaster (also impossible in the public mempool). Its PQ public key and rotation history live on ENSv2.",
    stack: [
      { track: "wgrwh", role: "Something only the alt mempool makes possible: >100k verification budget (PQ signatures) plus a flexible-state paymaster." },
      { track: "k58en", role: "PQ key directory: a Permissioned Resolver holds the current PQ key; rotation is a role-gated record update." },
    ],
    why: [
      "EVM PORST (a post-quantum signature scheme for the EVM) was a Cannes 2026 finalist; post-quantum projects have a 2-in-8 finalist rate.",
      "EF names ‘PQ-secure smart wallets’ as the first example for this track, and pairs it with ERC-20 / daily-quota paymasters.",
      "Deep cryptography reaches the finals even without sponsor prizes: Lean Silicon (a proof-generation chip) was a Lisbon finalist.",
    ],
    gap: "EVM PORST proposed a signature scheme; Frame Wallet ships a usable wallet on devnets that only the alt mempool can admit.",
    build: [
      "Verifier: an on-chain verifier for a PQ scheme (e.g. a SPHINCS+/Falcon port, or WOTS+ for the demo) in the account's validation frame.",
      "Account: an EIP-8141 account whose code decides validity; keyed nonces.",
      "Paymaster: daily-quota ERC-20 paymaster reading state the public mempool would reject.",
      "Submission: through the workshop sidecar/bundler to a devnet; show the admitted transaction on the devnet explorer.",
      "ENSv2: alice.eth resolver record `pq-key` with role-gated rotation; the wallet UI resolves recipients' PQ keys.",
    ],
    plan: [
      { when: "0–8h", what: "Devnet + sidecar running; submit a trivial frame tx." },
      { when: "8–20h", what: "PQ verifier in validation; gas measurements versus the 100k budget." },
      { when: "20–28h", what: "Daily-quota paymaster; second admitted transaction." },
      { when: "28–36h", what: "ENSv2 key directory, wallet UI, write-up of trade-offs." },
    ],
    demo: "Show the same PQ-signed transaction rejected by the public mempool and admitted by the alt mempool (explorer link), paid in an ERC-20 via the quota paymaster.",
    checklist: [
      "EF: a link to your admitted transaction on the devnet explorer or code that submits one; the team explains the design, code and trade-offs. One EF prize per project.",
      "ENS: ENSv2 central (the key directory), live demo, open source.",
    ],
    risks: [
      "Devnets during a hackathon can be unstable; record evidence early.",
      "ENS judges may see the key directory as secondary; drop ENS and go deep on EF if needed.",
    ],
    precedents: [
      { uuid: "kkcfo", note: "EVM PORST: PQ signature scheme on the EVM; finalist." },
      { uuid: "y1t2h", note: "Commitment Issues: human signature for agent-written commits; World." },
      { uuid: "5qssg", note: "LeekDIY: refuse-by-default signing hardware; finalist." },
    ],
    theme: { label: "post-quantum / native AA", rx: "post-quantum|quantum|eip-?8141|frame transaction" },
    difficulty: "Very hard",
  },
  {
    slug: "releaser",
    name: "Releaser",
    oneLiner: "Milestone escrow for freelancers: USDC on Arc releases automatically when a Chainlink CRE workflow sees the pull request merged and CI green.",
    pitch:
      "India has one of the world's largest freelance developer workforces, and cross-border clients often pay late. Releaser lets a client fund milestones in USDC on Arc (built end to end in Arc Studio). A CRE workflow watches the GitHub repository; when the milestone's PR merges with green CI, funds release. Disputes go to a small panel of World-verified arbiters, and the client can fund from another chain through a conditional cross-chain transfer.",
    stack: [
      { track: "wbfrd", role: "Conditional escrow with onchain dispute and automatic release in USDC, built in Arc Studio." },
      { track: "w9szr", role: "CRE workflow connecting the chain to the GitHub API as the release oracle." },
      { track: "r9s3z", role: "Arbiters must be verified unique humans: the trust moment that makes the dispute panel credible." },
    ],
    why: [
      "Arc's stablecoin-logic track has rewarded payment products with a real counterparty: Onda (per-play artist payouts) took 1st, PayMate 2nd.",
      "Arc + Chainlink is a recurring pair (3 projects); Vouch DeFi won Arc + Chainlink + World together.",
      "Escrow is crowded (58 projects in 2026), but none use code-merge events as the release condition, which keeps the pitch specific.",
    ],
    gap: "Clawback adjudicates agent disputes with AI; Releaser removes most disputes by releasing on objective signals (merge + CI) and keeps humans only for the rest.",
    build: [
      "Arc Studio: prompt the escrow (milestones, deadlines, dispute window, arbiter votes) and let Studio write and test the contract; keep the shareable Studio URL.",
      "CRE workflow: poll GitHub for a merged PR on the milestone branch with passing checks; sign and call release(milestone).",
      "Disputes: client or freelancer opens a dispute; three arbiters verified with IDKit vote; majority releases or refunds.",
      "Cross-chain funding via Circle's forwarder (bonus consideration in Arc's brief).",
      "Architecture diagram + frontend + backend (all required by Arc).",
    ],
    plan: [
      { when: "0–8h", what: "Arc Studio escrow contract with tests; shareable Studio URL." },
      { when: "8–16h", what: "CRE GitHub workflow (simulated) releasing a milestone." },
      { when: "16–24h", what: "Dispute flow with IDKit-verified arbiters." },
      { when: "24–32h", what: "Frontend for client and freelancer; architecture diagram." },
      { when: "32–36h", what: "Video showing Studio, a merge-triggered release and a dispute." },
    ],
    demo: "Merge a PR on stage: CI goes green, CRE fires, and 500 USDC lands in the freelancer's wallet on Arc; a second milestone is disputed and resolved by verified arbiters.",
    checklist: [
      "Arc: built in Arc Studio with a shareable project URL and Studio shown in the demo; a working frontend + backend + architecture diagram; video + docs; GitHub/Replit link; state which bounty.",
      "Chainlink: CRE workflow connecting the chain and the GitHub API, with a CLI simulation.",
      "World: IDKit with server-side verification, the credential rationale, an alternative path, a debrief.",
    ],
    risks: [
      "Arc Studio is required as the starting point; don't hand-write the contracts first.",
      "GitHub state can be faked by a client-owned repo; document the trust model.",
    ],
    precedents: [
      { uuid: "q1we4", note: "Onda: per-play payouts to artists; Arc 1st." },
      { uuid: "xxesg", note: "PayMate: PSP credit with Arc + Chainlink CRE; Arc 2nd." },
      { uuid: "vpmw2", note: "Clawback: agent payment escrow with AI disputes on Arc; ENS." },
      { uuid: "hfvw3", note: "Vouch DeFi: Arc + Chainlink + World triple winner." },
      { uuid: "yf694", note: "Karwan: trade market with protected USDC payments; Chainlink." },
    ],
    theme: { label: "escrow", rx: "\\bescrow" },
    difficulty: "Medium",
    local: "Built for Indian freelancers paid by overseas clients.",
  },
  {
    slug: "pocket-money",
    name: "Pocket Money Agent",
    oneLiner: "A phone-first agent that buys digital services for a student from a weekly USDC allowance, asking a parent only when it would overspend.",
    pitch:
      "Students already pay for notes, practice tests and AI tools, but parents have no way to give an agent a budget. Pocket Money Agent uses Circle's Marketplace Discovery API to find services, shows the price before buying, pays with nanopayments on Arc, and keeps a clear history. Purchases over the weekly limit send the parent a World ID Agent Pass approval; a denial cancels the purchase.",
    stack: [
      { track: "7k8v1", role: "Mobile-first consumer agent discovering and paying for services via the Discovery API, with spend limits, approvals and history." },
      { track: "yjusb", role: "The parent's fresh approval is the protected action above the limit; the denied path is part of the demo." },
    ],
    why: [
      "Agent shopping with budgets reached the finals: Omamoris ('give your AI agent a budget, not your keys') was a Tokyo 2026 finalist.",
      "Arc's agent-commerce winners pay per use: NanoCrawl (1st), Mars (Arc + Hedera + World), and C.E.S.T.A Agent (a voice agent that pays) took 2nd.",
      "Arc's brief asks for exactly this shape: discovery, nanopayments, spend limits, approvals, history, and a user with no crypto knowledge.",
    ],
    gap: "Mars and NanoCrawl are agent-to-agent; Pocket Money is the consumer side with a family trust model, which is what this new Arc track targets.",
    build: [
      "Arc Studio scaffold: wallet setup with Circle wallets so the student never sees keys.",
      "Discovery API: search services by category, show price and provider, cache results.",
      "Nanopayments: pay per use in USDC on Arc; receipts in the history view.",
      "Limits: weekly allowance and per-purchase cap enforced in the contract; over-limit purchases trigger a parent Agent Pass approval validated by the backend.",
      "PWA with a three-tap flow: ask, review the price, approve.",
    ],
    plan: [
      { when: "0–8h", what: "Arc Studio project, Circle wallet onboarding, Discovery API search." },
      { when: "8–16h", what: "Nanopayment purchase + history." },
      { when: "16–24h", what: "Allowance contract + Agent Pass approval and denial." },
      { when: "24–32h", what: "Mobile polish and an architecture diagram." },
      { when: "32–36h", what: "Video on a phone with Studio shown." },
    ],
    demo: "On a phone: the student asks for a practice test, the agent finds two providers, buys the cheaper for $0.40, then a $12 course triggers the parent's Agent Pass prompt, which the parent declines.",
    checklist: [
      "Arc: built in Arc Studio with a shareable URL, a working frontend + backend + architecture diagram, video + docs, GitHub/Replit link, the bounty named.",
      "World: Agent Pass full journey, denied path, backend validation, debrief.",
    ],
    risks: [
      "The Discovery API is new; confirm which services are live on testnet before designing the catalogue.",
      "Minors and payments: present it as a family-controlled demo with test funds.",
    ],
    precedents: [
      { uuid: "rn3nc", note: "Omamoris: agent shops within a budget, without keys; finalist." },
      { uuid: "egxyi", note: "NanoCrawl: agents pay per page via nanopayments; Arc 1st." },
      { uuid: "ua1qc", note: "Mars: agents buy verified skills; Arc + Hedera + World." },
      { uuid: "wkud7", note: "C.E.S.T.A Agent: voice agent that books and pays; Arc 2nd." },
      { uuid: "mygz6", note: "Lifeline: a verified human owes the agent's debt; World." },
    ],
    theme: { label: "allowance / family-controlled agent spending", rx: "pocket money|allowance|parental|for (?:kids|students|teens)|spend(?:ing)? limit" },
    difficulty: "Medium",
  },
  {
    slug: "rpc-atlas",
    name: "RPC Atlas",
    oneLiner: "Every public chain and RPC endpoint mirrored into Arkiv, with live health and privacy probes run through Anon-RPC, queryable by anyone without an API key.",
    pitch:
      "Every wallet depends on chain/RPC registries, but those are static JSON files with no health, latency or privacy data. RPC Atlas imports a public chain registry into Arkiv entities (filterable by chain id, features and privacy policy) and runs probes that write short-lived health entities (latency, block lag, supported methods). The same probes measure Anon-RPC across networks, which EF lists as a wanted ‘network health checker’.",
    stack: [
      { track: "yzqse", role: "Mirror public data Ethereum depends on (Arkiv names chain and RPC registries as ideas), with a re-runnable import script." },
      { track: "sa1mi", role: "A health checker running Anon-RPC against multiple networks; the app's own reads go through Anon-RPC." },
    ],
    why: [
      "Arkiv's Mirror brief names ‘chain and RPC registries’ directly; reach is enormous, since every wallet ships one.",
      "Registry/indexing projects already win elsewhere: AgentIndex (ENS 2nd), ZoneProof (Hedera) and Junto (ENS records as the data layer).",
      "Nobody in the dataset has built on Anon-RPC, and EF lists the health checker as an idea; expiring Arkiv entities fit health data naturally.",
    ],
    gap: "Static registries tell you an RPC exists; RPC Atlas tells you whether it is up and what it learns about you, and anyone can query it without asking permission.",
    build: [
      "Import: pull a public chain registry (confirm its license allows republishing and link it in the README) into chain{chainId, name, features} and rpc{url, chainId, tracking, privacyPolicy} entities.",
      "Probes: a worker measures latency, head lag and method support every few minutes and writes health{rpc, ts, ms, lag} entities expiring after an hour.",
      "Anon-RPC: run the same probes through Anon-RPC per network; publish the comparison.",
      "Frontend: search by chain or feature, rank RPCs by health; every read goes through Anon-RPC.",
      "Docs: /arkiv/schema.md, friction.md, reach.md, why-arkiv.md, data-quality.md.",
    ],
    plan: [
      { when: "0–8h", what: "Import script writing chain + rpc entities to the Arkiv testnet; one runnable query." },
      { when: "8–16h", what: "Probe worker + expiring health entities." },
      { when: "16–24h", what: "Anon-RPC probes + comparison view." },
      { when: "24–32h", what: "Search UI over Arkiv queries; the five /arkiv files." },
      { when: "32–36h", what: "Video showing a query a wallet would run." },
    ],
    demo: "Run the README query ‘mainnet RPCs with p50 latency under 200 ms and no tracking’ live against Arkiv, then show Anon-RPC's overhead per network from the same probes.",
    checklist: [
      "Arkiv Mirror: built from scratch; data license allows republishing (linked); not Sourcify data; a re-runnable import script; writes to the current testnet with a query people use; README with wallet addresses + a query; the judged /arkiv files.",
      "EF: the app routes its RPC reads through Anon-RPC by default (a simple demo app is enough for a harness/worker). One EF prize per project.",
    ],
    risks: [
      "Probing third-party RPCs: rate-limit politely and only call public read methods.",
      "Registry licenses vary; verify before importing.",
    ],
    precedents: [
      { uuid: "psxxo", note: "AgentIndex: ingest + cross-check + trust signals; ENS 2nd." },
      { uuid: "9iujc", note: "ZoneProof: public zoning data onchain; Hedera." },
      { uuid: "2vhgw", note: "Junto: ENS records as the data layer; ENS." },
    ],
    theme: { label: "RPC / node health tooling", rx: "rpc (?:health|latency|registry)|chainlist|node operator|observability" },
    difficulty: "Medium",
  },
  {
    slug: "bhishi",
    name: "Bhishi",
    oneLiner: "A Mumbai savings circle (bhishi/chit fund) on Hedera's native services: no Solidity, one seat per verified human, auctions logged on HCS.",
    pitch:
      "Millions of Indian households run bhishi and chit-fund circles on trust and WhatsApp. Bhishi rebuilds one with Hedera's native services only: an HTS membership token per seat, scheduled transactions for monthly contributions, an HCS topic for sealed auction bids where members bid a discount to take the pot, and a mirror-node dashboard. World IDKit makes sure every seat is a distinct human, and a Chainlink CRE workflow handles reminders and missed payments.",
    stack: [
      { track: "cxton", role: "Complete app with the JS SDK and no Solidity, using HTS, HCS and Scheduled Transactions plus the mirror node." },
      { track: "r9s3z", role: "One human per seat: Proof of Human as the minimum credential for a scarce benefit (the pot)." },
      { track: "w9szr", role: "CRE workflow for reminders and default handling from off-chain signals." },
    ],
    why: [
      "Savings circles have won sponsor prizes before (Tanda, Saving Circles and Yield Circle at Buenos Aires 2025), but none reached the finals, so this is a sponsor-prize play.",
      "Hedera's no-Solidity winners lean on HCS as a log or coordination layer: DIVE built a commit-reveal vote on HCS, Ognef keeps action trails there, Proof of Plate uses it for product passports.",
      "The local name and mechanics (bid-for-the-pot auctions) differ from the Latin American tandas that won before.",
    ],
    gap: "Earlier circles were smart-contract pools; Bhishi uses only native Hedera services and adds the auction mechanic Indian chit funds rely on.",
    build: [
      "HTS: one membership NFT per seat; KYC flag set after IDKit verification.",
      "Scheduled Transactions: monthly contributions as scheduled transfers that members co-sign.",
      "HCS: commit-reveal auction bids per round; the lowest-discount bidder takes the pot, the discount is shared.",
      "Mirror node: dashboard of rounds, contributions and bids.",
      "CRE: reminder and default workflow reading payment status and notifying members.",
    ],
    plan: [
      { when: "0–8h", what: "HTS seats + IDKit gate + scheduled contribution on testnet." },
      { when: "8–18h", what: "HCS commit-reveal auction + payout." },
      { when: "18–26h", what: "Mirror-node dashboard; CRE reminder workflow (simulated)." },
      { when: "26–36h", what: "Run three rounds with five test members; video of 5 minutes or less." },
    ],
    demo: "Five members, one month: contributions execute as scheduled transactions, three members bid on HCS, the winner takes the pot at a 6% discount, and a sixth account fails IDKit and cannot join.",
    checklist: [
      "Hedera: JS/TS or Python SDK with no Solidity; at least two native services; a public repo + README; a video of 5 minutes or less.",
      "World: IDKit with server-side verification, the credential rationale, an alternative path, a debrief.",
      "Chainlink: CRE workflow with a simulation.",
    ],
    risks: [
      "Lowest prize ceiling in this list ($1,000 per Hedera winner); pick it if your team knows Hedera SDKs well.",
      "Chit funds are regulated in India; present as a technical prototype.",
    ],
    precedents: [
      { uuid: "5hxbp", note: "DIVE: commit-reveal voting on HCS with no Solidity; finalist." },
      { uuid: "dqsm0", note: "Ognef: verifiable action trails on Hedera; Hedera no-Solidity." },
      { uuid: "8v7ck", note: "Proof of Plate: product passports on Hedera; no-Solidity." },
    ],
    theme: { label: "savings circles / ROSCA", rx: "\\bchit\\b|rosca|\\btanda\\b|savings circle|saving circles|bhishi" },
    difficulty: "Medium",
    local: "Bhishi is the Marathi name for the savings circles Mumbai families already run.",
  },
];
