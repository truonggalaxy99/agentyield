export interface SeoPlaybookPage {
  slug: string;
  title: string;
  headline: string;
  intentKeyword: string;
  category: "Agentic SEO" | "x402 Monetization" | "A2A & MCP" | "Platform Guides";
  summary: string;
  painPoint: string;
  checklist: string[];
  sampleDomain: string;
}

export const SEO_PLAYBOOKS: SeoPlaybookPage[] = [
  {
    slug: "llms-txt-generator-nextjs",
    title: "Next.js llms.txt & llms-full.txt Generator (2026 Standard)",
    headline: "Auto-Generate /llms.txt for Next.js App Router Sites",
    intentKeyword: "llms.txt generator nextjs",
    category: "Agentic SEO",
    summary:
      "Audit your Next.js deployment and generate a spec-compliant /llms.txt route so ChatGPT, Claude, and Perplexity cite your product accurately.",
    painPoint:
      "Client-hydrated bundles and dense navigation menus dilute LLM context windows, causing AI assistants to hallucinate pricing or miss your docs.",
    checklist: [
      "Serve plain Markdown at /llms.txt with H1 project title and blockquote summary",
      "Group canonical docs, pricing, and API endpoints under H2 sections",
      "Expose /llms-full.txt for single-request RAG ingestion",
    ],
    sampleDomain: "vercel.com",
  },
  {
    slug: "x402-payment-required-api-monetization",
    title: "x402 HTTP 402 Payment Required API Generator & Verifier",
    headline: "Monetize Any REST or Next.js API Per-Call with x402 & USDC",
    intentKeyword: "x402 payment required middleware",
    category: "x402 Monetization",
    summary:
      "Turn any serverless endpoint into an accountless machine-payable API accepting $0.01–$5.00 in USDC/USDT on Base and BNB Smart Chain.",
    painPoint:
      "Stripe fixed fees ($0.30) and OAuth signup forms block autonomous AI agents from buying single API calls mid-workflow.",
    checklist: [
      "Return HTTP 402 with machine-readable payment requirements JSON",
      "Support low-gas EVM rails (Base USDC & BNB Smart Chain USDT)",
      "Verify on-chain Transfer logs deterministically via public RPC before serving payload",
    ],
    sampleDomain: "x402.org",
  },
  {
    slug: "a2a-well-known-agent-json-validator",
    title: "A2A /.well-known/agent.json Validator & Generator",
    headline: "Validate and Build Your /.well-known/agent.json Capability Card",
    intentKeyword: ".well-known/agent.json generator",
    category: "A2A & MCP",
    summary:
      "Make your SaaS or API discoverable to multi-agent orchestrators by publishing a valid A2A Agent Card at /.well-known/agent.json.",
    painPoint:
      "Without a standardized Agent Card, autonomous orchestrators cannot infer your API capabilities, rate limits, or x402 pricing.",
    checklist: [
      "Serve application/json with CORS enabled at /.well-known/agent.json",
      "Declare skills, endpoint URLs, and supported authentication/payment schemes",
      "Cross-reference /llms.txt for human + LLM fallback documentation",
    ],
    sampleDomain: "cloudflare.com",
  },
  {
    slug: "ai-crawler-robots-txt-gptbot-claudebot",
    title: "AI Crawler robots.txt Checker (OAI-SearchBot, ClaudeBot, PerplexityBot)",
    headline: "Audit Your robots.txt for AI Search Visibility vs Scraper Control",
    intentKeyword: "ai crawler robots.txt checker",
    category: "Agentic SEO",
    summary:
      "Check whether legacy robots.txt rules accidentally block ChatGPT Search, Claude, or Perplexity from recommending your business.",
    painPoint:
      "Blanket bot blocks added in 2023–2024 often unintentionally hide your product from high-converting AI search engines in 2026.",
    checklist: [
      "Separate search/citation bots (OAI-SearchBot, PerplexityBot) from bulk training crawlers",
      "Allow landing, pricing, and /llms.txt routes",
      "Gate high-cost compute APIs behind HTTP 402 (x402) instead of IP bans",
    ],
    sampleDomain: "stripe.com",
  },
  {
    slug: "bnb-chain-usdt-x402-agent-paywall",
    title: "BNB Smart Chain (BSC) USDT Paywall for AI Agents & APIs",
    headline: "Accept BEP-20 USDT & USDC Per API Request from AI Agents",
    intentKeyword: "bnb smart chain agentic payments x402",
    category: "x402 Monetization",
    summary:
      "Configure low-fee BNB Smart Chain (eip155:56) USDT settlement on your HTTP endpoints with automatic viem receipt verification.",
    painPoint:
      "Global developers and Web3 agents hold liquidity in BEP-20 USDT and need instant sub-second confirmation without fiat payment gateways.",
    checklist: [
      "Use official Binance-Peg USDT contract 0x55d398326f99059fF775485246999027B3197955",
      "Verify 18-decimal ERC-20 Transfer event logs directly from BSC RPC",
      "Advertise eip155:56 support inside /.well-known/agent.json",
    ],
    sampleDomain: "bnbchain.org",
  },
  {
    slug: "base-usdc-micropayments-for-mcp-servers",
    title: "Base USDC Micropayments for Remote MCP Servers",
    headline: "Monetize Remote Model Context Protocol (MCP) Tools with Base USDC",
    intentKeyword: "monetize mcp server base usdc",
    category: "A2A & MCP",
    summary:
      "Add per-invocation Base Mainnet USDC billing to remote MCP tools and HTTP APIs without API key management.",
    painPoint:
      "Hosting public MCP servers exposes expensive external API calls unless every premium tool call settles micro-fees upfront.",
    checklist: [
      "Accept native Circle USDC on Base (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913)",
      "Price high-margin deterministic audits between $0.05 and $0.50 per call",
      "Emit structured 402 challenges agents can parse automatically",
    ],
    sampleDomain: "base.org",
  },
  {
    slug: "shopify-agentic-commerce-readiness-audit",
    title: "Shopify & E-Commerce Agentic Readiness Audit Tool",
    headline: "Check If AI Shopping Agents Can Discover & Recommend Your Store",
    intentKeyword: "shopify agentic commerce audit",
    category: "Platform Guides",
    summary:
      "Verify JSON-LD Product schemas, /llms.txt catalog summaries, and AI search bot permissions for e-commerce storefronts.",
    painPoint:
      "AI shopping assistants skip stores that lack clean Schema.org Offer metadata or block OAI-SearchBot at the CDN layer.",
    checklist: [
      "Expose Product + Offer JSON-LD with live price and availability",
      "Ensure TTFB under 800ms for headless and storefront pages",
      "Provide a clean /sitemap.xml and /llms.txt category overview",
    ],
    sampleDomain: "shopify.com",
  },
  {
    slug: "saas-ai-search-visibility-perplexity-chatgpt",
    title: "SaaS AI Search Visibility & Citation Score Checker",
    headline: "Measure Your SaaS Readiness for ChatGPT, Gemini & Perplexity Answers",
    intentKeyword: "ai search visibility checker saas",
    category: "Agentic SEO",
    summary:
      "Run a live 6-point technical inspection covering latency, /llms.txt, /.well-known/agent.json, robots.txt, and JSON-LD.",
    painPoint:
      "B2B buyers increasingly ask AI assistants to shortlist SaaS vendors before ever visiting Google Search.",
    checklist: [
      "Score 85+ on AgentYield's 6-signal technical readiness check",
      "Publish clear comparison & pricing facts in machine-readable Markdown",
      "Add SoftwareApplication JSON-LD to your homepage",
    ],
    sampleDomain: "linear.app",
  },
  {
    slug: "fastapi-python-x402-pay-per-request-api",
    title: "FastAPI Python x402 Pay-Per-Request Endpoint Blueprint",
    headline: "Monetize Python FastAPI & AI Inference Endpoints with HTTP 402",
    intentKeyword: "fastapi x402 monetization python",
    category: "Platform Guides",
    summary:
      "Audit existing FastAPI services and generate agent-discovery manifests + HTTP 402 USDC payment gates.",
    painPoint:
      "Python data & ML APIs burn GPU/CPU credits quickly without per-call micro-settlement.",
    checklist: [
      "Pair FastAPI OpenAPI /openapi.json with /.well-known/agent.json",
      "Gate expensive POST inference endpoints with HTTP 402 challenges",
      "Document input/output schemas inside /llms-full.txt",
    ],
    sampleDomain: "tiangolo.com",
  },
  {
    slug: "cloudflare-workers-agent-json-llms-txt",
    title: "Cloudflare Workers Agentic Web Setup (llms.txt + agent.json)",
    headline: "Ship Edge-Cached Agent Discovery Files on Cloudflare Workers",
    intentKeyword: "cloudflare workers llms.txt agent.json",
    category: "Platform Guides",
    summary:
      "Test your Cloudflare-fronted domain for bot-fight false positives and deploy edge-cached agent manifests.",
    painPoint:
      "Aggressive WAF challenge pages often return HTTP 403 HTML challenges to legitimate LLM tool fetchers.",
    checklist: [
      "Verify unchallenged HTTP 200 JSON/Markdown responses on /.well-known/agent.json and /llms.txt",
      "Keep edge TTFB below 150ms globally",
      "Return HTTP 402 instead of 403 on monetized machine APIs",
    ],
    sampleDomain: "workers.cloudflare.com",
  },
  {
    slug: "open-source-github-bounty-radar-usd",
    title: "Live Paid Open-Source GitHub Bounty Radar (Verified USD Issues)",
    headline: "Find Real Open GitHub Issues Paying $25–$500+ in USD Bounties",
    intentKeyword: "paid github bounties open source live",
    category: "x402 Monetization",
    summary:
      "Filter out dead or mirror-spam issues and rank real upstream open-source bounties by expected USD payout and competition.",
    painPoint:
      "GitHub search results for label:bounty are flooded with $0 badges, closed duplicates, and mirror bots.",
    checklist: [
      "Resolve aggregator issues back to their real upstream GitHub repository",
      "Prioritize 0-PR issues created in the last 72 hours",
      "Verify maintainer activity and clear acceptance tests before writing code",
    ],
    sampleDomain: "github.com",
  },
  {
    slug: "autonomous-agent-api-storefront-blueprint",
    title: "How to Launch an Autonomous Agent API Storefront in 2026",
    headline: "Turn Deterministic Web Utilities into a 24/7 x402 Micro-SaaS",
    intentKeyword: "agent api storefront x402 micro saas",
    category: "x402 Monetization",
    summary:
      "Combine free diagnostic utility, programmatic SEO landing pages, and HTTP 402 on-chain settlement into a zero-maintenance web asset.",
    painPoint:
      "Traditional micro-SaaS requires customer support, chargeback handling, and complex subscription webhooks.",
    checklist: [
      "Offer an instant free diagnostic tier that proves value in 3 seconds",
      "Sell deterministic artifact bundles via HTTP 402 (USDC/USDT) with zero account creation",
      "Publish /llms.txt and /.well-known/agent.json so AI agents discover your paid API organically",
    ],
    sampleDomain: "vercel.com",
  },
];
