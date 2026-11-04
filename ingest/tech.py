"""Deterministic technology detection from a project's own text.

Results are labelled 'text-detected' in the UI: they mean "the team's own
description mentions X", not an official ETHGlobal tag.
"""
import re

TECH_PATTERNS: dict[str, str] = {
    "Solidity": r"\bSolidity\b",
    "Foundry": r"\bFoundry\b|\bforge test\b",
    "Hardhat": r"\bHardhat\b",
    "Vyper": r"\bVyper\b",
    "Rust": r"\bRust\b",
    "Move": r"\bMove language\b|\bSui Move\b|\bAptos Move\b",
    "Cairo": r"\bCairo\b",
    "Noir": r"\bNoir\b",
    "Circom": r"\bCircom\b",
    "zkVM / RISC Zero / SP1": r"\bRISC ?Zero\b|\bSP1\b|\bzkVM\b",
    "Zero-knowledge proofs": r"\bzero[- ]knowledge\b|\bZK[- ]?proofs?\b|\bzk-?SNARKs?\b|\bGroth16\b|\bPLONK\b",
    "TEE": r"\bTEEs?\b|\bTrusted Execution Environment|\bIntel SGX\b|\bTDX\b",
    "FHE": r"\bFHE\b|\bfully homomorphic\b",
    "MPC": r"\bMPC\b|\bmulti-party computation\b",
    "Next.js": r"\bNext\.?js\b",
    "React": r"\bReact\b(?! Native)",
    "React Native / Expo": r"\bReact Native\b|\bExpo\b",
    "TypeScript": r"\bTypeScript\b",
    "Python": r"\bPython\b|\bFastAPI\b",
    "Node.js": r"\bNode\.?js\b|\bExpress\b",
    "Go": r"\bGolang\b|\bGo backend\b",
    "viem / wagmi": r"\bviem\b|\bwagmi\b",
    "ethers.js": r"\bethers(?:\.js)?\b",
    "Supabase": r"\bSupabase\b",
    "PostgreSQL": r"\bPostgres(?:QL)?\b",
    "IPFS": r"\bIPFS\b|\bPinata\b",
    "LLM / AI agents": r"\bLLMs?\b|\bAI agents?\b|\bagentic\b",
    "OpenAI": r"\bOpenAI\b|\bGPT-?\d",
    "Claude / Anthropic": r"\bClaude\b|\bAnthropic\b",
    "Gemini": r"\bGemini\b",
    "MCP": r"\bMCP\b|\bModel Context Protocol\b",
    "x402": r"\bx402\b",
    "ERC-4337 / Account abstraction": r"\bERC-?4337\b|\baccount abstraction\b|\bsmart accounts?\b|\bpaymaster\b",
    "EIP-7702": r"\bEIP-?7702\b",
    "ERC-8004": r"\bERC-?8004\b",
    "Uniswap v4 hooks": r"\bv4 hooks?\b|\bUniswap v4\b|\bhooks? contract\b",
    "Chainlink CCIP": r"\bCCIP\b",
    "Chainlink CRE": r"\bCRE\b|\bChainlink Runtime Environment\b",
    "Chainlink Data Feeds / VRF / Functions": r"\bChainlink (?:Data Feeds?|Price Feeds?|VRF|Data Streams|Functions|Automation)\b",
    "World ID": r"\bWorld ?ID\b",
    "World MiniKit / Mini App": r"\bMiniKit\b|\bMini ?Apps?\b",
    "World AgentKit": r"\bAgent ?Kit\b",
    "IDKit": r"\bIDKit\b",
    "ENS / subnames": r"\bENS\b|\bsubnames?\b",
    "Hedera HTS": r"\bHTS\b|\bHedera Token Service\b",
    "Hedera HCS": r"\bHCS\b|\bHedera Consensus Service\b",
    "Hedera Agent Kit": r"\bHedera Agent Kit\b",
    "0G Storage": r"\b0G Storage\b",
    "0G Compute": r"\b0G Compute\b|\b0G Private Computer\b",
    "iNFT / ERC-7857": r"\biNFTs?\b|\bERC-?7857\b",
    "1inch Fusion / LOP": r"\bFusion\+?\b|\bLimit Order Protocol\b",
    "1inch Aqua / SwapVM": r"\bAqua\b|\bSwapVM\b",
    "USDC / CCTP": r"\bUSDC\b|\bCCTP\b",
    "Circle Gateway / Wallets": r"\bCircle Gateway\b|\bCircle Wallets?\b|\bDeveloper-Controlled Wallets\b|\bModular Wallets\b",
    "Nanopayments": r"\bnanopayments?\b",
    "Arkiv": r"\bArkiv\b",
    "Swarm": r"\bEthereum Swarm\b|\bSwarm (?:storage|Bee|network|reference|feed)\b|\bBee node\b|\bethswarm\b",
    "LayerZero": r"\bLayerZero\b",
    "Privy": r"\bPrivy\b",
    "Dynamic": r"\bDynamic (?:SDK|wallet|Labs)\b",
    "WalletConnect / Reown": r"\bWalletConnect\b|\bReown\b",
    "The Graph": r"\bThe Graph\b|\bsubgraphs?\b",
    "Base": r"\bBase (?:Sepolia|mainnet|chain)\b|\bon Base\b",
    "Optimism / OP Stack": r"\bOP Stack\b|\bOptimism\b",
    "Arbitrum": r"\bArbitrum\b",
    "Solana": r"\bSolana\b",
    "Sui": r"\bSui\b",
    "Flow": r"\bFlow (?:EVM|blockchain)\b",
    "Celo": r"\bCelo\b",
    "Polygon": r"\bPolygon\b",
    "Stablecoins": r"\bstablecoins?\b",
    "Prediction markets": r"\bprediction markets?\b",
    "RWA / tokenization": r"\bRWAs?\b|\breal[- ]world assets?\b|\btokeniz",
}

_COMPILED = {k: re.compile(v, re.I if k not in ("CRE", "MPC") else 0) for k, v in TECH_PATTERNS.items()}
# Case-sensitive acronyms to avoid false positives.
for k in ("Chainlink CRE", "MPC", "TEE", "FHE", "Hedera HTS", "Hedera HCS", "ENS / subnames", "MCP", "React", "React Native / Expo",
          "Node.js", "Base", "Flow", "1inch Aqua / SwapVM", "Rust", "Foundry", "Express", "Sui", "Move", "Celo", "Gemini", "Polygon"):
    if k not in TECH_PATTERNS:
        continue
    _COMPILED[k] = re.compile(TECH_PATTERNS[k])


def detect(*texts: str | None) -> list[str]:
    blob = "\n".join(t for t in texts if t)
    return sorted(k for k, rx in _COMPILED.items() if rx.search(blob))
