import { metric } from "@vercel/functions";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD } from "@/lib/config";
import { verifyOnchainPayment } from "@/lib/payment-verifier";
import { runAgentReadinessAudit } from "@/lib/scanner";
import { buildX402ChallengeResponse } from "@/lib/x402";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const targetUrl = req.nextUrl.searchParams.get("url") || "https://stripe.com";
  const txHash =
    req.headers.get("x-payment-tx") || req.nextUrl.searchParams.get("txHash") || "";
  const rawChain = (
    req.headers.get("x-payment-chain") ||
    req.nextUrl.searchParams.get("chain") ||
    "base"
  ).toLowerCase();
  const chain: "base" | "bsc" = rawChain === "bsc" ? "bsc" : "base";

  if (!txHash.trim()) {
    metric("x402.challenge_issued", 1, { endpoint: "pro_pack" });
    const resourceUrl = `${req.nextUrl.origin}/api/v1/pro-pack`;
    const challenge = buildX402ChallengeResponse({
      resourceUrl,
      description:
        "Audit any domain for Agentic Web Readiness and generate a complete 6-file production deployment bundle (llms.txt, llms-full.txt, robots.txt, .well-known/agent.json, x402-middleware.ts, schema-jsonld.html). Accepts USDC on Base and USDT on BNB Smart Chain.",
      priceUsd: PRO_PACK_PRICE_USD,
      usdcBaseUnits: "250000", // $0.25 USDC (6 decimals)
      usdtBscUnits: "250000000000000000", // $0.25 USDT (18 decimals)
      category: "tools/developer",
      tags: ["llms-txt", "agent-json", "seo", "x402", "developer-tools"],
      queryParamsExample: { url: "https://stripe.com" },
    });

    return NextResponse.json(challenge.body, {
      status: 402,
      headers: challenge.headers,
    });
  }

  try {
    const verification = await verifyOnchainPayment({
      txHash,
      chain,
      recipientAddress: DEFAULT_PAYOUT_ADDRESS,
    });

    if (!verification.verified) {
      metric("x402.payment_verified", 1, { outcome: "rejected", chain });
      return NextResponse.json(
        {
          x402Version: 2,
          error: "Payment Verification Failed",
          verification,
        },
        { status: 402, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    const { audit, artifacts } = await runAgentReadinessAudit(targetUrl);
    metric("x402.payment_verified", 1, { outcome: "verified", chain });

    return NextResponse.json(
      {
        unlocked: true,
        payment: verification,
        audit,
        artifacts,
      },
      {
        status: 200,
        headers: { "Access-Control-Allow-Origin": "*" },
      }
    );
  } catch (err) {
    metric("x402.payment_verified", 1, { outcome: "error", chain });
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to generate Pro Pack after verification.",
      },
      { status: 400 }
    );
  } finally {
    metric("x402.duration_ms", performance.now() - startedAt);
  }
}
