export const APP_NAME = "AgentYield";
export const APP_TAGLINE =
  "Autonomous Agentic Web Readiness Audit, x402 Paid API & Live USD Bounty Radar";

// Public self-custodial EVM revenue address (generated locally; private key stays strictly in local .secrets/)
export const DEFAULT_PAYOUT_ADDRESS =
  process.env.NEXT_PUBLIC_PAYOUT_ADDRESS ||
  process.env.PAYOUT_EVM_ADDRESS ||
  "0xcf067AA6BfE8399eC81Ad5334e625cc216AEc9C2";

export const PRO_PACK_PRICE_USD = "0.25";

export interface SupportedChainConfig {
  key: "base" | "bsc";
  name: string;
  networkId: string;
  chainId: number;
  rpcUrls: string[];
  explorerTxUrl: string;
  nativeSymbol: string;
  minNativeWei: bigint;
  tokens: {
    symbol: string;
    address: string;
    decimals: number;
    minUnits: bigint;
    humanAmount: string;
  }[];
}

export const SUPPORTED_CHAINS: Record<"base" | "bsc", SupportedChainConfig> = {
  base: {
    key: "base",
    name: "Base Mainnet",
    networkId: "eip155:8453",
    chainId: 8453,
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com"],
    explorerTxUrl: "https://basescan.org/tx/",
    nativeSymbol: "ETH",
    minNativeWei: BigInt("80000000000000"), // 0.00008 ETH (~$0.25)
    tokens: [
      {
        symbol: "USDC",
        address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        decimals: 6,
        minUnits: BigInt("250000"), // 0.25 USDC
        humanAmount: "0.25 USDC",
      },
    ],
  },
  bsc: {
    key: "bsc",
    name: "BNB Smart Chain (BSC)",
    networkId: "eip155:56",
    chainId: 56,
    rpcUrls: ["https://bsc-dataseed.binance.org", "https://bsc-rpc.publicnode.com"],
    explorerTxUrl: "https://bscscan.com/tx/",
    nativeSymbol: "BNB",
    minNativeWei: BigInt("350000000000000"), // 0.00035 BNB (~$0.25)
    tokens: [
      {
        symbol: "USDT",
        address: "0x55d398326f99059fF775485246999027B3197955",
        decimals: 18,
        minUnits: BigInt("250000000000000000"), // 0.25 USDT
        humanAmount: "0.25 USDT",
      },
      {
        symbol: "USDC",
        address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
        decimals: 18,
        minUnits: BigInt("250000000000000000"), // 0.25 USDC
        humanAmount: "0.25 USDC",
      },
    ],
  },
};

export interface PartnerRecommendation {
  id: string;
  triggerCheckId: string;
  title: string;
  description: string;
  cta: string;
  url: string;
  tag: string;
}

export const PARTNER_RECOMMENDATIONS: PartnerRecommendation[] = [
  {
    id: "edge-hosting",
    triggerCheckId: "latency",
    title: "Deploy Edge-Cached APIs & Functions on Vercel",
    description:
      "Cut TTFB below 150ms for AI crawlers and x402 agent buyers with Fluid Compute & global CDN caching.",
    cta: "Launch on Edge ->",
    url: process.env.NEXT_PUBLIC_REF_HOSTING_URL || "https://vercel.com",
    tag: "Infrastructure",
  },
  {
    id: "waf-bot",
    triggerCheckId: "robots_txt",
    title: "Protect Paid Endpoints with Cloudflare WAF & AI Crawl Control",
    description:
      "Allow verified AI buyers (ChatGPT, Claude, Perplexity) while blocking unauthenticated scrapers at the edge.",
    cta: "Configure AI Crawl Control ->",
    url: process.env.NEXT_PUBLIC_REF_CDN_URL || "https://www.cloudflare.com",
    tag: "Security & Monetization",
  },
  {
    id: "agent-wallet",
    triggerCheckId: "x402_headers",
    title: "Accept Instant USDC / USDT via x402 Protocol",
    description:
      "Monetize any REST or MCP endpoint per-request with HTTP 402 Payment Required on Base & BNB Smart Chain.",
    cta: "Read x402 Spec ->",
    url: "https://x402.org",
    tag: "Agentic Payments",
  },
];
