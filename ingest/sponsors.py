"""Strict 12-sponsor allowlist.

Sponsors are matched by ETHGlobal *organization UUID*, never by fuzzy name
matching. The canonical UUIDs below were read from the official ETHGlobal
Mumbai 2026 prizes page (https://ethglobal.com/events/mumbai/prizes), where
each sponsor block embeds its organization record. ETHGlobal keeps the same
organization UUID across events (e.g. World = 3zpxc at Cannes 2026 and Mumbai
2026), so a historical award is attributed to a sponsor only when the award's
organization UUID is one of these.

`extra_org_uuids` may hold additional, manually verified organization UUIDs
for historical aliases (e.g. a pre-rename organization). Each entry must carry
an evidence note. Nothing is added automatically.
"""

FINALIST_ORG_UUID = "xdat5"  # ETHGlobal organization; finalist prizes have prize.type == "finalist"

SPONSORS = [
    {"id": "world", "name": "World", "org_uuid": "3zpxc", "aliases": ["Worldcoin"], "website": "world.org"},
    {"id": "1inch", "name": "1inch", "org_uuid": "if0ri", "aliases": [], "website": "1inch.com"},
    {"id": "0g", "name": "0G", "org_uuid": "g8xu4", "aliases": ["0G Labs"], "website": "0g.ai"},
    {"id": "uniswap-foundation", "name": "Uniswap Foundation", "org_uuid": "026zc", "aliases": [], "website": "uniswapfoundation.org"},
    {"id": "arc", "name": "Arc", "org_uuid": "tc25z", "aliases": [], "website": "arc.network"},
    {"id": "hedera", "name": "Hedera", "org_uuid": "bdi3h", "aliases": [], "website": "hedera.com"},
    {"id": "arkiv", "name": "Arkiv", "org_uuid": "nw0ep", "aliases": [], "website": "arkiv.network"},
    {"id": "whitechain", "name": "Whitechain", "org_uuid": "g3b9z", "aliases": [], "website": "whitechain.io"},
    {"id": "ethereum-foundation", "name": "Ethereum Foundation", "org_uuid": "24tud", "aliases": [], "website": "ethereum.foundation"},
    {"id": "ens", "name": "ENS", "org_uuid": "bw7y9", "aliases": [], "website": "ens.domains"},
    {"id": "definitive", "name": "Definitive", "org_uuid": "x3j1y", "aliases": ["Definitive Finance"], "website": "definitive.fi"},
    {"id": "chainlink", "name": "Chainlink", "org_uuid": "f8ku2", "aliases": ["Chainlink Labs"], "website": "chain.link"},
]

# Manually verified historical organization UUIDs: {org_uuid: (sponsor_id, evidence)}
EXTRA_ORG_UUIDS: dict[str, tuple[str, str]] = {}

ORG_TO_SPONSOR: dict[str, str] = {s["org_uuid"]: s["id"] for s in SPONSORS}
for _uuid, (_sid, _evidence) in EXTRA_ORG_UUIDS.items():
    ORG_TO_SPONSOR[_uuid] = _sid

ALLOWED_ORG_UUIDS = set(ORG_TO_SPONSOR)


def sponsor_for_org(org_uuid: str | None) -> str | None:
    if not org_uuid:
        return None
    return ORG_TO_SPONSOR.get(org_uuid)


# Text patterns used ONLY for the "mentions sponsor tech" indicator.
# A mention is never treated as a bounty win.
MENTION_PATTERNS = {
    "world": r"\bWorld ?ID\b|\bMiniKit\b|\bIDKit\b|\bWorld App\b|\bWorld Chain\b|\bWorldcoin\b|\bWorld Agent ?Kit\b",
    "1inch": r"\b1inch\b",
    "0g": r"\b0G\b",
    "uniswap-foundation": r"\bUniswap\b",
    "arc": r"\bArc (?:Network|testnet|Studio|chain|L1|mainnet)\b|\bon Arc\b|\bCircle'?s Arc\b",
    "hedera": r"\bHedera\b|\bHBAR\b|\bHashScan\b",
    "arkiv": r"\bArkiv\b",
    "whitechain": r"\bWhitechain\b",
    "ethereum-foundation": r"\bEthereum Foundation\b|\banon-rpc\b|\bEIP-8141\b",
    "ens": r"\bENS\b|\bENSv2\b|\b[a-z0-9-]+\.eth\b",
    "definitive": r"\bDefinitive\b|\bFlash API\b",
    "chainlink": r"\bChainlink\b|\bCCIP\b|\bChainlink CRE\b|\bCRE workflow",
}
