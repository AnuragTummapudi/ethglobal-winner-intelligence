/**
 * The problem each Top 15 idea solves and concrete use cases.
 * Written as scenarios, not market statistics: no figures here are claimed as data.
 */

export interface Problem {
  who: string;
  pain: string;
  today: string;
}

export interface UseCase {
  who: string;
  scenario: string;
  outcome: string;
}

export const PROBLEMS: Record<string, { problem: Problem; useCases: UseCase[] }> = {
  hookscan: {
    problem: {
      who: "Traders, wallets, aggregators and LPs routing through Uniswap v4 pools",
      pain: "Any address can deploy a hook that runs code inside every swap. A hook can quietly take a cut, block withdrawals or behave differently for large trades, and nothing in a swap UI shows which kind you are about to trust.",
      today: "People rely on reputation, audit PDFs for a handful of famous hooks, or simply avoid hooked pools, which leaves most new hooks with no users.",
    },
    useCases: [
      { who: "A wallet team", scenario: "Before showing a route, the wallet resolves the hook's ENS record and reads its risk score.", outcome: "Routes through critical-risk hooks are hidden; medium-risk ones show a warning with the report link." },
      { who: "A hook developer launching a new pool", scenario: "They deploy, Hookscan's CRE workflow picks it up, and a public report appears within minutes.", outcome: "The developer gets a credible, neutral ‘passed’ badge to show LPs instead of asking them to trust a tweet." },
      { who: "An LP choosing where to add liquidity", scenario: "They compare three ETH/USDC pools with different hooks in the Hookscan explorer.", outcome: "They see measured fee take and permission flags side by side and pick the pool whose behaviour matches its description." },
    ],
  },
  dabba: {
    problem: {
      who: "Restaurants, cloud kitchens, pharmacies and housing societies handing parcels to robots or riders",
      pain: "Robot or locker deliveries hand the item to whoever has the code. The wrong person collects it, nobody can say which decision the system made and why, and paying for the delivery usually needs an app and a card.",
      today: "OTP codes over SMS, photos as proof of delivery, and disputes settled by support calls.",
    },
    useCases: [
      { who: "A pharmacy delivering prescription medicine", scenario: "The robot reaches the building; the recipient must pass a fresh World ID check before the box opens.", outcome: "Medicine only reaches a verified person, and the episode log shows exactly when and how the handoff was approved." },
      { who: "A cloud kitchen running lunch deliveries to offices", scenario: "The robot chooses between two corridors at each junction using a 0G model, logging every decision with its request id.", outcome: "When a delivery is late, the kitchen replays the log and sees which checkpoint caused it." },
      { who: "A resident who receives a parcel", scenario: "They scan the QR on the box and pay the delivery fee in USDT without owning gas or seeing a wallet prompt.", outcome: "Paying feels like scanning a shop QR, and the merchant has an on-chain receipt for the fee." },
    ],
  },
  oddsvm: {
    problem: {
      who: "Market makers and builders of prediction markets",
      pain: "Every new market needs its own liquidity pool, so long-tail questions (one cricket over, one player's score) launch with thin books and wide spreads. Capital sits idle in many separate pools.",
      today: "Teams seed each market by hand or rely on a central operator to quote everything off-chain.",
    },
    useCases: [
      { who: "A sports prediction app during a match", scenario: "It opens twenty markets per innings (next wicket, runs in the over) and one Aqua position quotes all of them.", outcome: "Every market has prices from the first ball without twenty separate pools." },
      { who: "A market maker", scenario: "They deposit once into Aqua and set the liquidity parameter b per market category.", outcome: "Their capital works across all open markets and they adjust risk with one number instead of rebalancing pools." },
      { who: "A trader after a match result", scenario: "They try to buy the winning side seconds after the result is known.", outcome: "The v4 freeze hook rejects the trade, so late information cannot drain liquidity." },
    ],
  },
  "ghost-swap": {
    problem: {
      who: "Anyone who checks balances or gets a quote in a DeFi app",
      pain: "The RPC provider behind the app sees your IP, your addresses, every token you look at and the size of trades you are about to make, before you sign anything. That profile can be sold, leaked or used against your trade.",
      today: "Users run their own node (rare), switch RPC URLs by hand, or accept the leak because no swap UI offers an alternative.",
    },
    useCases: [
      { who: "A large holder preparing a sizable swap", scenario: "They check prices across pools for an hour before deciding.", outcome: "No provider can link those quote requests to their address or trade size." },
      { who: "A journalist or activist paid in crypto", scenario: "They check their balance and convert to stablecoins from a shared network.", outcome: "Their address is not tied to their IP or browsing session at the RPC layer." },
      { who: "A dApp team auditing their own privacy", scenario: "They load their app through the leak meter.", outcome: "They see exactly which calls expose user data and which ones still bypass Anon-RPC, with numbers they can publish." },
    ],
  },
  nominee: {
    problem: {
      who: "Families of people who hold crypto",
      pain: "When a holder dies or becomes incapacitated, the assets are usually lost: heirs don't know the wallets exist or have no keys. Sharing a seed phrase in advance means trusting someone with everything today.",
      today: "Seed phrases written in a will, a sealed envelope with a relative, or custodial accounts that defeat the point of self-custody.",
    },
    useCases: [
      { who: "A parent with savings across a few wallets", scenario: "They nominate two children with 60/40 shares and check in every 30 days with World ID.", outcome: "While they check in, nothing changes; if they stop, heirs can claim after a grace period without ever having seen a seed phrase." },
      { who: "An heir after a death in the family", scenario: "They receive a notice, verify they are a unique human, and claim their share through the executor agent.", outcome: "The share arrives to their own wallet; a second heir who has not verified yet keeps their share locked until they do." },
      { who: "A traveller going off-grid for months", scenario: "They extend the check-in window before leaving.", outcome: "Inactivity during the trip does not trigger the plan by mistake." },
    ],
  },
  kal: {
    problem: {
      who: "People who want a creative daily habit but don't write or draw",
      pain: "Journaling apps rely on typing in English. Most AI art apps make one-off images, with no reason to come back tomorrow and no way to share privately with a few friends.",
      today: "Voice notes in chat groups that disappear in the scroll, or a stories feature on a platform that owns your content.",
    },
    useCases: [
      { who: "A college student in Mumbai", scenario: "They record a minute in Hinglish on the train home; the next morning a four-panel comic of their day is ready.", outcome: "A daily ritual that takes one minute, with a reason to open the app tomorrow." },
      { who: "A grandparent who prefers speaking Marathi", scenario: "They narrate a story from their childhood.", outcome: "The family gets an illustrated version that stays for the owner and is visible to relatives for 24 hours." },
      { who: "An iAI holder with daily 0G credits", scenario: "They sign in with their 0G account and spend credits that would otherwise expire.", outcome: "Unused credits turn into something they can keep, and their balance visibly goes down per comic." },
    ],
  },
  "proof-of-trader": {
    problem: {
      who: "Retail traders who follow other traders' calls",
      pain: "Leaderboards are full of bots and duplicate accounts with cherry-picked results, and copying a call means placing your own order late, by hand, at a worse price.",
      today: "Following influencers on X or Telegram, screenshots as proof of performance, and centralized copy-trading platforms that hold your funds.",
    },
    useCases: [
      { who: "A new trader with a small balance", scenario: "They follow a verified leader and cap each copied trade at 2% of their balance.", outcome: "Leader orders are mirrored as limit or TWAP orders scaled to their cap, executed from their own wallet." },
      { who: "A skilled trader building an audience", scenario: "They verify once, claim a name like asha.copy.eth, and earn a fee on every order their followers copy.", outcome: "Their track record is written by the platform to their ENS record, so it can't be faked or deleted when a trade goes wrong." },
      { who: "A trading community running a monthly contest", scenario: "They use Proof-of-Trader's leaderboard as the scoreboard.", outcome: "One human gets one slot, so the winner is a person, not the operator of fifty accounts." },
    ],
  },
  chai: {
    problem: {
      who: "Small merchants and freelancers who want to accept stablecoins",
      pain: "Crypto checkout today means asking customers to install a wallet, hold gas and copy addresses, and merchants get no refunds, no order webhooks and nothing their accountant can use.",
      today: "Sharing a wallet address in chat, checking the explorer by hand to confirm payment, and keeping records in a spreadsheet.",
    },
    useCases: [
      { who: "A tea stall near a college", scenario: "They print a QR standee with chaiwala.pay.eth; a foreign student pays in USDT with no gas.", outcome: "The stall sees the payment instantly on a phone dashboard, the same way it would with UPI." },
      { who: "An online store", scenario: "The developer adds the widget in about 20 lines; orders trigger webhooks to their backend.", outcome: "Paid orders update automatically and the merchant can issue a partial refund in one click." },
      { who: "A design studio billing overseas clients", scenario: "They send payment links with due dates and export the month's payments at the end of the month.", outcome: "The accountant receives a CSV with invoice numbers and tax fields instead of explorer links." },
    ],
  },
  sona: {
    problem: {
      who: "Households who save in gold, and DeFi users who want gold exposure",
      pain: "Physical gold is safe but illiquid: borrowing against it means visiting a lender, and selling small amounts is costly. Tokenized gold usually lives on one chain with no rules about who may hold it.",
      today: "Gold loans from banks or lenders, gold ETFs that need a brokerage account, and wrapped tokens that lose their compliance rules once bridged.",
    },
    useCases: [
      { who: "A family saving for a wedding", scenario: "They buy gold tokens gram by gram over a year from a regulated issuer.", outcome: "They hold reserve-backed gold that the issuer can prove and freeze if required, without storing jewellery." },
      { who: "A small business owner needing short-term cash", scenario: "They bridge 20 g of gold tokens and borrow USDC against them in an allowlisted pool.", outcome: "They get cash without selling their gold, and the restriction travels with the token." },
      { who: "A compliance officer at the issuer", scenario: "They update the reserve figure and freeze a wallet flagged by KYC.", outcome: "The change is enforced on every chain the token reached, including inside the Uniswap pool." },
    ],
  },
  bhasha402: {
    problem: {
      who: "Developers building AI agents and apps for Indian users",
      pain: "Speech and translation APIs for Indian languages need a monthly plan, an API key and a credit card, which doesn't work for an agent that needs ten seconds of transcription once in a while.",
      today: "Hard-coding one provider's key into the agent, paying for unused quota, or skipping regional languages altogether.",
    },
    useCases: [
      { who: "A farmer-support helpline bot", scenario: "It receives a voice question in Telugu and pays per second to transcribe and translate it.", outcome: "The bot handles regional languages without a subscription, and the owner sees every payment in the HCS log." },
      { who: "A video platform's captioning agent", scenario: "It compares two speech providers' prices and quality, then pays the cheaper one.", outcome: "Captions in Hindi and Tamil cost only the seconds actually processed." },
      { who: "A team that set a monthly budget for its agents", scenario: "An agent tries to transcribe a two-hour recording that exceeds the limit.", outcome: "The owner gets an Agent Pass prompt, declines it, and the agent stops before spending." },
    ],
  },
  "frame-wallet": {
    problem: {
      who: "Long-term holders, institutions and wallet builders preparing for quantum computers",
      pain: "Today's account signatures are expected to become breakable by large quantum computers. Post-quantum signatures exist, but verifying them costs more gas than the public mempool allows, so a PQ wallet can't be used today.",
      today: "Waiting for protocol changes, or keeping funds in wallets that will need an emergency migration later.",
    },
    useCases: [
      { who: "A treasury holding funds for years", scenario: "It moves cold reserves into an account that only accepts post-quantum signatures.", outcome: "The funds no longer depend on a signature scheme a future quantum computer could break." },
      { who: "A user who only holds USDC", scenario: "They pay transaction fees in USDC through the daily-quota paymaster.", outcome: "They never need ETH for gas, within a daily limit that protects the paymaster." },
      { who: "Someone sending to a PQ wallet", scenario: "Their wallet resolves alice.eth and reads her current post-quantum public key.", outcome: "They always use her latest key, even after she rotates it." },
    ],
  },
  releaser: {
    problem: {
      who: "Freelance developers and the clients who hire them across borders",
      pain: "Freelancers deliver code and then wait weeks for payment, or never get paid; clients worry about paying upfront for work that never ships. Platforms take a large cut to sit in the middle.",
      today: "Upfront deposits, marketplace escrow with high fees, or invoices and polite reminder emails.",
    },
    useCases: [
      { who: "A freelancer in Pune building an app for a US startup", scenario: "The client funds three milestones in USDC; each releases when the milestone PR merges and CI passes.", outcome: "The freelancer is paid within minutes of the merge, without chasing an invoice." },
      { who: "A client who is unhappy with a delivery", scenario: "They open a dispute before the merge-triggered release.", outcome: "Three verified human arbiters vote and the escrow releases or refunds based on their decision." },
      { who: "A small agency subcontracting work", scenario: "They fund the escrow from another chain using a cross-chain transfer.", outcome: "They pay from wherever their treasury sits, and the subcontractor receives USDC on Arc." },
    ],
  },
  "pocket-money": {
    problem: {
      who: "Students and the parents who pay for their online tools",
      pain: "Students need small paid services (practice tests, notes, AI tools) but don't have cards. Parents either share a card and lose control, or approve every small purchase by hand.",
      today: "Borrowing a parent's card, gift cards, or skipping the paid tool.",
    },
    useCases: [
      { who: "A class 12 student before exams", scenario: "They ask the agent for physics practice tests; it finds two providers and buys the cheaper one from the weekly allowance.", outcome: "They get the test in seconds without a card or a crypto wallet." },
      { who: "A parent", scenario: "Their child's agent tries to buy a course above the weekly limit.", outcome: "The parent gets a World ID Agent Pass prompt and can approve or decline; declining stops the purchase." },
      { who: "A parent reviewing the month", scenario: "They open the history screen.", outcome: "Every purchase shows what was bought, from whom and for how much." },
    ],
  },
  "rpc-atlas": {
    problem: {
      who: "Wallet developers, dApp teams and node operators",
      pain: "Chain and RPC lists are static files: they say an endpoint exists, not whether it is up, slow or tracking users. Teams discover a dead or slow RPC when users complain.",
      today: "Hard-coded RPC lists, paid monitoring services, or trial and error.",
    },
    useCases: [
      { who: "A wallet adding a new network", scenario: "It queries Arkiv for RPCs on that chain with low latency and no tracking.", outcome: "The wallet ships healthy defaults without running its own monitoring." },
      { who: "A dApp whose RPC goes down", scenario: "Its frontend reads the latest health entities and switches to the best live endpoint.", outcome: "Users keep working during the outage." },
      { who: "Someone evaluating Anon-RPC", scenario: "They compare its latency against direct RPCs per network on the comparison page.", outcome: "They see the real cost of private reads before adopting it." },
    ],
  },
  bhishi: {
    problem: {
      who: "Families, colleagues and neighbours who run savings circles",
      pain: "Circles run on trust and a WhatsApp group: someone tracks payments in a notebook, auctions are informal, a member may stop paying after taking the pot, and the organiser can disappear with the money.",
      today: "An organiser keeps records by hand, collects cash or bank transfers, and settles disputes in person.",
    },
    useCases: [
      { who: "Ten colleagues saving monthly", scenario: "Contributions run as scheduled transactions, and each month members bid on HCS for the pot.", outcome: "Everyone can see who paid and who won, without trusting one organiser's notebook." },
      { who: "A member with an urgent expense", scenario: "They place the highest discount bid to take this month's pot early.", outcome: "They get the money when they need it, and the discount is shared with the other members." },
      { who: "A circle worried about fake members", scenario: "Every seat requires a Proof of Human check.", outcome: "One person cannot join under several names to take multiple pots." },
    ],
  },
};
