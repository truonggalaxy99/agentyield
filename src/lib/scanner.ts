import { DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD } from "./config";

export interface AuditCheck {
  id: string;
  label: string;
  passed: boolean;
  score: number;
  maxScore: number;
  detail: string;
  recommendation: string;
}

export interface AuditResult {
  targetUrl: string;
  origin: string;
  hostname: string;
  scannedAt: string;
  totalScore: number;
  grade: "A+" | "A" | "B" | "C" | "D" | "F";
  latencyMs: number;
  metadata: {
    title: string;
    description: string;
    discoveredLinks: { label: string; href: string }[];
  };
  checks: AuditCheck[];
  previewLlmsTxt: string;
}

export interface ProPackArtifacts {
  "llms.txt": string;
  "llms-full.txt": string;
  "robots.txt": string;
  ".well-known/agent.json": string;
  "x402-middleware.ts": string;
  "schema-jsonld.html": string;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^\[?fc00:/i,
  /^\[?fe80:/i,
  /\.local$/i,
  /\.internal$/i,
];

export function normalizeAndValidateTargetUrl(raw: string): URL {
  const trimmed = raw.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProto);
  } catch {
    throw new Error("Invalid URL format. Example: https://example.com");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }
  if (!parsed.hostname.includes(".")) {
    throw new Error("Please enter a valid public domain name.");
  }
  for (const pattern of PRIVATE_HOST_PATTERNS) {
    if (pattern.test(parsed.hostname)) {
      throw new Error("Private or local network addresses cannot be scanned.");
    }
  }
  return parsed;
}

async function safeFetchText(
  url: string,
  timeoutMs = 4500
): Promise<{ ok: boolean; status: number; text: string; headers: Headers; durationMs: number }> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "AgentYield-AuditBot/1.0 (+https://agentyield.vercel.app)",
        Accept: "text/html,text/plain,application/json,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    const text = (await res.text()).slice(0, 120_000);
    return {
      ok: res.ok,
      status: res.status,
      text,
      headers: res.headers,
      durationMs: Date.now() - started,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      text: "",
      headers: new Headers(),
      durationMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractHtmlMetadata(html: string, origin: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 140)
    : new URL(origin).hostname;

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i) ||
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  const description = descMatch
    ? descMatch[1].replace(/\s+/g, " ").trim().slice(0, 260)
    : `Official web platform and machine-readable services for ${new URL(origin).hostname}.`;

  const hasJsonLd = /<script[^>]+type=["']application\/ld\+json["']/i.test(html);
  const hasOpenGraph = /<meta[^>]+property=["']og:title["']/i.test(html);

  const linkRegex = /<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const seen = new Set<string>();
  const discoveredLinks: { label: string; href: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(html)) !== null && discoveredLinks.length < 10) {
    const rawHref = match[1].trim();
    const rawLabel = match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!rawLabel || rawLabel.length < 2 || rawLabel.length > 60) continue;
    try {
      const resolved = new URL(rawHref, origin);
      if (resolved.origin !== origin) continue;
      if (seen.has(resolved.href)) continue;
      seen.add(resolved.href);
      discoveredLinks.push({ label: rawLabel, href: resolved.href });
    } catch {
      // skip invalid hrefs
    }
  }

  return { title, description, hasJsonLd, hasOpenGraph, discoveredLinks };
}

function computeGrade(score: number): AuditResult["grade"] {
  if (score >= 92) return "A+";
  if (score >= 80) return "A";
  if (score >= 65) return "B";
  if (score >= 50) return "C";
  if (score >= 35) return "D";
  return "F";
}

export async function runAgentReadinessAudit(rawUrl: string): Promise<{
  audit: AuditResult;
  artifacts: ProPackArtifacts;
}> {
  const parsed = normalizeAndValidateTargetUrl(rawUrl);
  const origin = parsed.origin;
  const hostname = parsed.hostname;

  const [rootRes, robotsRes, llmsRes, agentJsonRes, sitemapRes] = await Promise.all([
    safeFetchText(parsed.href, 5000),
    safeFetchText(`${origin}/robots.txt`, 4000),
    safeFetchText(`${origin}/llms.txt`, 4000),
    safeFetchText(`${origin}/.well-known/agent.json`, 4000),
    safeFetchText(`${origin}/sitemap.xml`, 4000),
  ]);

  const meta = extractHtmlMetadata(rootRes.text, origin);
  const checks: AuditCheck[] = [];

  // 1. Root reachability & TTFB Latency (15 pts)
  const fastEnough = rootRes.status > 0 && rootRes.durationMs <= 1200;
  const reachable = rootRes.status >= 200 && rootRes.status < 500;
  checks.push({
    id: "latency",
    label: "Edge Reachability & Agent TTFB",
    passed: reachable && fastEnough,
    score: !reachable ? 0 : fastEnough ? 15 : 8,
    maxScore: 15,
    detail: !reachable
      ? "Target returned network error or 5xx status."
      : `HTTP ${rootRes.status} in ${rootRes.durationMs}ms.`,
    recommendation: fastEnough
      ? "Response latency is fast enough for real-time LLM tool calls."
      : "Cache responses at the CDN edge to keep agent tool-call latency under 1,000ms.",
  });

  // 2. /llms.txt Machine-Readable Context (25 pts)
  const hasValidLlmsTxt =
    llmsRes.ok &&
    llmsRes.text.trim().length > 40 &&
    !/<!DOCTYPE html>/i.test(llmsRes.text.slice(0, 200));
  checks.push({
    id: "llms_txt",
    label: "/llms.txt LLM Context Manifest",
    passed: hasValidLlmsTxt,
    score: hasValidLlmsTxt ? 25 : 0,
    maxScore: 25,
    detail: hasValidLlmsTxt
      ? `Found active /llms.txt (${llmsRes.text.length} bytes).`
      : "Missing /llms.txt markdown index for ChatGPT, Claude, and Perplexity.",
    recommendation: hasValidLlmsTxt
      ? "Keep /llms.txt synced whenever new product or API routes ship."
      : "Publish /llms.txt at your domain root so LLMs ingest accurate pricing, docs, and API links.",
  });

  // 3. /.well-known/agent.json A2A Discovery Card (20 pts)
  let validAgentJson = false;
  if (agentJsonRes.ok && !/<!DOCTYPE html>/i.test(agentJsonRes.text.slice(0, 200))) {
    try {
      const parsedCard = JSON.parse(agentJsonRes.text);
      validAgentJson = Boolean(parsedCard && (parsedCard.name || parsedCard.capabilities));
    } catch {
      validAgentJson = false;
    }
  }
  checks.push({
    id: "agent_json",
    label: "/.well-known/agent.json (A2A Agent Card)",
    passed: validAgentJson,
    score: validAgentJson ? 20 : 0,
    maxScore: 20,
    detail: validAgentJson
      ? "Valid A2A Agent Card JSON detected."
      : "No /.well-known/agent.json capability manifest found.",
    recommendation: validAgentJson
      ? "A2A discovery card is live for autonomous multi-agent routing."
      : "Deploy /.well-known/agent.json declaring endpoints, skills, and authentication/payment schemes.",
  });

  // 4. AI Crawler Governance in /robots.txt (15 pts)
  const hasRobots =
    robotsRes.ok && !/<!DOCTYPE html>/i.test(robotsRes.text.slice(0, 200)) && robotsRes.text.length > 10;
  const mentionsAiBots = /GPTBot|ClaudeBot|PerplexityBot|Google-Extended|OAI-SearchBot/i.test(
    robotsRes.text
  );
  checks.push({
    id: "robots_txt",
    label: "AI Crawler Policy (/robots.txt)",
    passed: hasRobots && mentionsAiBots,
    score: hasRobots && mentionsAiBots ? 15 : hasRobots ? 8 : 0,
    maxScore: 15,
    detail:
      hasRobots && mentionsAiBots
        ? "Explicit AI search crawler directives detected in /robots.txt."
        : hasRobots
          ? "Standard /robots.txt found, but no explicit AI search bot rules (OAI-SearchBot, ClaudeBot, PerplexityBot)."
          : "Missing /robots.txt.",
    recommendation:
      "Explicitly allow AI answer-engine bots on public landing/docs pages while gating paid API routes with x402.",
  });

  // 5. Structured Data (JSON-LD + Sitemap.xml) (15 pts)
  const hasSitemap =
    sitemapRes.ok && /<urlset|<sitemapindex/i.test(sitemapRes.text.slice(0, 1000));
  const structuredScore = (meta.hasJsonLd ? 8 : meta.hasOpenGraph ? 4 : 0) + (hasSitemap ? 7 : 0);
  checks.push({
    id: "structured_data",
    label: "JSON-LD Schema & XML Sitemap",
    passed: structuredScore >= 12,
    score: structuredScore,
    maxScore: 15,
    detail: `JSON-LD: ${meta.hasJsonLd ? "Yes" : "No"} | OpenGraph: ${meta.hasOpenGraph ? "Yes" : "No"} | Sitemap: ${hasSitemap ? "Yes" : "No"}`,
    recommendation:
      "Add Schema.org WebApplication / SoftwareApplication JSON-LD and /sitemap.xml for deterministic entity extraction.",
  });

  // 6. x402 Agentic Monetization Readiness (10 pts)
  const hasX402Signal =
    rootRes.status === 402 ||
    Boolean(rootRes.headers.get("x-payment-required")) ||
    /x402/i.test(agentJsonRes.text) ||
    /x402/i.test(llmsRes.text);
  checks.push({
    id: "x402_headers",
    label: "x402 Autonomous Payment Readiness",
    passed: hasX402Signal,
    score: hasX402Signal ? 10 : 0,
    maxScore: 10,
    detail: hasX402Signal
      ? "x402 payment signaling detected."
      : "No HTTP 402 / x402 machine-payable endpoints advertised.",
    recommendation:
      "Expose high-value data or actions via HTTP 402 Payment Required so autonomous agents can pay you per call in USDC/USDT.",
  });

  const totalScore = checks.reduce((acc, c) => acc + c.score, 0);
  const artifacts = buildBespokeArtifacts(origin, hostname, meta);

  const audit: AuditResult = {
    targetUrl: parsed.href,
    origin,
    hostname,
    scannedAt: new Date().toISOString(),
    totalScore,
    grade: computeGrade(totalScore),
    latencyMs: rootRes.durationMs,
    metadata: {
      title: meta.title,
      description: meta.description,
      discoveredLinks: meta.discoveredLinks,
    },
    checks,
    previewLlmsTxt: artifacts["llms.txt"].split("\n").slice(0, 12).join("\n") + "\n\n# ... [Unlock full 6-file Production Bundle via x402 Pro Pack]",
  };

  return { audit, artifacts };
}

function buildBespokeArtifacts(
  origin: string,
  hostname: string,
  meta: {
    title: string;
    description: string;
    discoveredLinks: { label: string; href: string }[];
  }
): ProPackArtifacts {
  const linksSection =
    meta.discoveredLinks.length > 0
      ? meta.discoveredLinks.map((l) => `- [${l.label}](${l.href})`).join("\n")
      : `- [Home](${origin})\n- [API Health](${origin}/api/health)`;

  const llmsTxt = `# ${meta.title}

> ${meta.description}

## Core Navigation & Machine-Readable Endpoints
${linksSection}
- [Agent Capability Card](${origin}/.well-known/agent.json)
- [XML Sitemap](${origin}/sitemap.xml)

## Autonomous Agent Access & x402 Monetization
- Public documentation and landing pages are open to AI answer engines (OAI-SearchBot, ClaudeBot, PerplexityBot).
- Programmatic premium endpoints support HTTP 402 Payment Required (x402) settled in USDC/USDT.
`;

  const llmsFullTxt = `${llmsTxt}
## Integration Guide for Autonomous Agents
1. Discover capabilities from \`${origin}/.well-known/agent.json\`.
2. Call public read endpoints with standard HTTPS GET requests.
3. When calling paid endpoints that return \`HTTP 402 Payment Required\`, inspect the \`paymentRequirements\` JSON payload, settle the micro-fee (${PRO_PACK_PRICE_USD} USDC/USDT on Base or BNB Smart Chain), and retry with \`?txHash=<onchain_tx_hash>&chain=<base|bsc>\` or \`X-Payment-Tx\` header.
`;

  const robotsTxt = `# AI Search & Agentic Discovery Policy for ${hostname}
User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: *
Allow: /
Disallow: /api/private/

Sitemap: ${origin}/sitemap.xml
`;

  const agentJson = JSON.stringify(
    {
      schemaVersion: "1.0",
      name: meta.title,
      description: meta.description,
      url: origin,
      documentationUrl: `${origin}/llms.txt`,
      capabilities: {
        streaming: false,
        x402Payments: true,
        protocols: ["https", "x402"],
      },
      payment: {
        protocol: "x402",
        priceUsd: PRO_PACK_PRICE_USD,
        recipient: DEFAULT_PAYOUT_ADDRESS,
        networks: ["eip155:8453", "eip155:56"],
        assets: ["USDC", "USDT"],
      },
      skills: [
        {
          id: "primary-service",
          name: `${hostname} Core API`,
          endpoint: `${origin}/api/v1/pro`,
          method: "GET",
        },
      ],
    },
    null,
    2
  );

  const x402MiddlewareTs = `// Drop-in Next.js App Router x402 Payment Gate for ${hostname}
import { NextRequest, NextResponse } from "next/server";

const PAYOUT_WALLET = process.env.PAYOUT_EVM_ADDRESS || "${DEFAULT_PAYOUT_ADDRESS}";

export async function GET(req: NextRequest) {
  const txHash = req.headers.get("x-payment-tx") || req.nextUrl.searchParams.get("txHash");
  if (!txHash) {
    return NextResponse.json(
      {
        x402Version: 1,
        error: "Payment Required",
        accepts: [
          {
            scheme: "exact-evm-tx",
            network: "eip155:8453",
            asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            symbol: "USDC",
            maxAmountRequired: "250000",
            payTo: PAYOUT_WALLET,
          },
          {
            scheme: "exact-evm-tx",
            network: "eip155:56",
            asset: "0x55d398326f99059fF775485246999027B3197955",
            symbol: "USDT",
            maxAmountRequired: "250000000000000000",
            payTo: PAYOUT_WALLET,
          },
        ],
      },
      {
        status: 402,
        headers: { "X-Payment-Required": "x402; price=0.25; currency=USDC" },
      }
    );
  }

  // Forward txHash to your on-chain receipt verifier (viem getTransactionReceipt)
  return NextResponse.json({ unlocked: true, txHash, domain: "${hostname}" });
}
`;

  const schemaJsonLd = `<script type="application/ld+json">
${JSON.stringify(
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: meta.title,
    url: origin,
    description: meta.description,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "All",
  },
  null,
  2
)}
</script>`;

  return {
    "llms.txt": llmsTxt,
    "llms-full.txt": llmsFullTxt,
    "robots.txt": robotsTxt,
    ".well-known/agent.json": agentJson,
    "x402-middleware.ts": x402MiddlewareTs,
    "schema-jsonld.html": schemaJsonLd,
  };
}
