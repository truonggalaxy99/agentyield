import { metric } from "@vercel/functions";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_PAYOUT_ADDRESS } from "@/lib/config";
import { verifyOnchainPayment } from "@/lib/payment-verifier";
import { normalizeAndValidateTargetUrl, runAgentReadinessAudit } from "@/lib/scanner";
import { buildX402ChallengeResponse } from "@/lib/x402";

async function extractBrandSignals(origin: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(origin, {
      headers: { "User-Agent": "AgentYield-BrandIntel/1.0" },
      signal: controller.signal,
      redirect: "follow",
    });
    const html = (await res.text()).slice(0, 150_000);

    const ogImage =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
    const themeColor =
      html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
    const iconRaw =
      html.match(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i)?.[1] ||
      "/favicon.ico";
    let faviconUrl = `${origin}/favicon.ico`;
    try {
      faviconUrl = new URL(iconRaw, origin).href;
    } catch {
      // keep default
    }

    const socialPatterns: Record<string, RegExp> = {
      x_twitter: /https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/[A-Za-z0-9_]{2,40}/i,
      github: /https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]{2,60}/i,
      linkedin: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[A-Za-z0-9_.-]{2,80}/i,
      discord: /https?:\/\/(?:www\.)?(?:discord\.gg|discord\.com\/invite)\/[A-Za-z0-9_-]{2,40}/i,
      youtube: /https?:\/\/(?:www\.)?youtube\.com\/(?:@|c\/|channel\/)[A-Za-z0-9_.-]{2,60}/i,
    };

    const socials: Record<string, string> = {};
    for (const [key, rx] of Object.entries(socialPatterns)) {
      const m = html.match(rx);
      if (m) socials[key] = m[0];
    }

    const jsonLdBlocks: unknown[] = [];
    const ldRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let match: RegExpExecArray | null;
    while ((match = ldRegex.exec(html)) !== null && jsonLdBlocks.length < 3) {
      try {
        jsonLdBlocks.push(JSON.parse(match[1].trim()));
      } catch {
        // skip malformed blocks
      }
    }

    return {
      ogImage,
      faviconUrl,
      themeColor,
      socials,
      structuredEntities: jsonLdBlocks,
      serverHeader: res.headers.get("server") || null,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const domainParam =
    req.nextUrl.searchParams.get("domain") ||
    req.nextUrl.searchParams.get("url") ||
    "stripe.com";
  const txHash =
    req.headers.get("x-payment-tx") || req.nextUrl.searchParams.get("txHash") || "";
  const rawChain = (
    req.headers.get("x-payment-chain") ||
    req.nextUrl.searchParams.get("chain") ||
    "base"
  ).toLowerCase();
  const chain: "base" | "bsc" = rawChain === "bsc" ? "bsc" : "base";

  if (!txHash.trim()) {
    metric("x402.challenge_issued", 1, { endpoint: "brand_intel" });
    const resourceUrl = `${req.nextUrl.origin}/api/v1/brand-intel`;
    const challenge = buildX402ChallengeResponse({
      resourceUrl,
      description:
        "Real-time Brand & Domain Intelligence API for AI agents: extracts brand name, tagline, OpenGraph logo, favicon, theme color, official social profiles (X, GitHub, LinkedIn, Discord), Schema.org JSON-LD entities, and 6-signal Agentic Web Readiness score. Accepts USDC on Base ($0.05) and USDT on BNB Smart Chain.",
      priceUsd: "0.05",
      usdcBaseUnits: "50000", // $0.05 USDC (6 decimals)
      usdtBscUnits: "50000000000000000", // $0.05 USDT (18 decimals)
      category: "data/brand",
      tags: ["brand", "company-data", "logo", "domain-intel", "x402", "structured-json"],
      queryParamsExample: { domain: "stripe.com" },
    });

    return NextResponse.json(challenge.body, {
      status: 402,
      headers: challenge.headers,
    });
  }

  try {
    // Allow >= $0.05 USDC on Base (50000) or >= $0.05 USDT on BSC
    const verification = await verifyOnchainPayment({
      txHash,
      chain,
      recipientAddress: DEFAULT_PAYOUT_ADDRESS,
      minUsdCents: 5,
    });

    if (!verification.verified) {
      metric("x402.payment_verified", 1, { outcome: "rejected", chain });
      return NextResponse.json(
        { x402Version: 2, error: "Payment Verification Failed", verification },
        { status: 402, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    const parsed = normalizeAndValidateTargetUrl(domainParam);
    const [{ audit }, brandSignals] = await Promise.all([
      runAgentReadinessAudit(parsed.href),
      extractBrandSignals(parsed.origin),
    ]);

    metric("x402.payment_verified", 1, { outcome: "verified", chain });
    return NextResponse.json(
      {
        domain: parsed.hostname,
        origin: parsed.origin,
        brand: {
          name: audit.metadata.title,
          description: audit.metadata.description,
          faviconUrl: brandSignals.faviconUrl,
          ogImage: brandSignals.ogImage,
          themeColor: brandSignals.themeColor,
          socials: brandSignals.socials,
          structuredEntities: brandSignals.structuredEntities,
          serverHeader: brandSignals.serverHeader,
        },
        agentReadiness: {
          totalScore: audit.totalScore,
          grade: audit.grade,
          latencyMs: audit.latencyMs,
          checks: audit.checks,
        },
        payment: verification,
      },
      { headers: { "Access-Control-Allow-Origin": "*" } }
    );
  } catch (err) {
    metric("x402.payment_verified", 1, { outcome: "error", chain });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Brand intelligence extraction failed." },
      { status: 400 }
    );
  } finally {
    metric("x402.duration_ms", performance.now() - startedAt);
  }
}
