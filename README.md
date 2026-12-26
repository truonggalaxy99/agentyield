# AgentYield — Agentic Web Readiness Audit, x402 Paid API & Live USD Bounty Radar

**AgentYield** is an open-discovery, x402-monetized Micro-SaaS and API that inspects any domain for **Agentic Web Readiness** (`/llms.txt`, `/.well-known/agent.json`, AI crawler `robots.txt`, JSON-LD, edge TTFB, and `HTTP 402` headers) and generates complete deployment bundles settled via **on-chain USDC/USDT micropayments** on **Base** and **BNB Smart Chain**.

## Live Endpoints

- **Interactive Web Audit Studio**: `/`
- **Free 6-Signal Readiness API**: `GET /api/audit?url=https://vercel.com`
- **Paid x402 Production Bundle API (`$0.25` USDC/USDT)**: `GET /api/v1/pro-pack?url=https://vercel.com`
- **Live Verified USD GitHub Bounties API**: `GET /api/bounties`
- **Machine Discovery Manifests**: `/llms.txt`, `/llms-full.txt`, `/.well-known/agent.json`, `/sitemap.xml`

## x402 Autonomous Agent Flow

1. Request `GET /api/v1/pro-pack?url=https://target.com`
2. Receive `HTTP 402 Payment Required` with machine-readable `accepts` specification (`eip155:8453` Base USDC or `eip155:56` BSC USDT).
3. Settle `$0.25` on-chain and retry with `?txHash=0x...&chain=base` (or `X-Payment-Tx` header) for instant RPC receipt verification and artifact unlock.
