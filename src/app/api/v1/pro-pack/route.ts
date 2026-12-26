import { metric } from "@vercel/functions";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD, SUPPORTED_CHAINS } from "@/lib/config";
import { verifyOnchainPayment } from "@/lib/payment-verifier";
import { runAgentReadinessAudit } from "@/lib/scanner";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const targetUrl = req.nextUrl.searchParams.get("url") || "https://example.com";
  const txHash =
    req.headers.get("x-payment-tx") || req.nextUrl.searchParams.get("txHash") || "";
  const rawChain =
    (req.headers.get("x-payment-chain") || req.nextUrl.searchParams.get("chain") || "base").toLowerCase();
  const chain: "base" | "bsc" = rawChain === "bsc" ? "bsc" : "base";

  // Step 1: Standard HTTP 402 Payment Required Challenge (x402 Protocol)
  if (!txHash.trim()) {
    metric("x402.challenge_issued", 1, { endpoint: "pro_pack" });
    return NextResponse.json(
      {
        x402Version: 1,
        error: "Payment Required",
        message: `Settle $${PRO_PACK_PRICE_USD} in USDC or USDT on Base or BNB Smart Chain to unlock the complete 6-file Production Agentic Bundle for ${targetUrl}.`,
        priceUsd: PRO_PACK_PRICE_USD,
        recipient: DEFAULT_PAYOUT_ADDRESS,
        accepts: [
          {
            scheme: "exact-evm-tx",
            network: SUPPORTED_CHAINS.base.networkId,
            chainName: SUPPORTED_CHAINS.base.name,
            chainKey: "base",
            asset: SUPPORTED_CHAINS.base.tokens[0].address,
            symbol: "USDC",
            decimals: 6,
            maxAmountRequired: SUPPORTED_CHAINS.base.tokens[0].minUnits.toString(),
            humanAmount: "0.25 USDC",
            payTo: DEFAULT_PAYOUT_ADDRESS,
          },
          {
            scheme: "exact-evm-tx",
            network: SUPPORTED_CHAINS.bsc.networkId,
            chainName: SUPPORTED_CHAINS.bsc.name,
            chainKey: "bsc",
            asset: SUPPORTED_CHAINS.bsc.tokens[0].address,
            symbol: "USDT",
            decimals: 18,
            maxAmountRequired: SUPPORTED_CHAINS.bsc.tokens[0].minUnits.toString(),
            humanAmount: "0.25 USDT",
            payTo: DEFAULT_PAYOUT_ADDRESS,
          },
        ],
        retryInstructions: {
          queryParams: `?url=${encodeURIComponent(targetUrl)}&chain=<base|bsc>&txHash=<0x_your_tx_hash>`,
          headers: {
            "X-Payment-Tx": "<0x_your_tx_hash>",
            "X-Payment-Chain": "base | bsc",
          },
        },
      },
      {
        status: 402,
        headers: {
          "X-Payment-Required": `x402; price=${PRO_PACK_PRICE_USD}; currency=USDC; payTo=${DEFAULT_PAYOUT_ADDRESS}`,
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  // Step 2: Deterministic On-Chain Payment Verification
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
          x402Version: 1,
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
