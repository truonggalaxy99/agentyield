import { NextRequest, NextResponse } from "next/server";
import { APP_NAME, APP_TAGLINE, DEFAULT_PAYOUT_ADDRESS } from "@/lib/config";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  return NextResponse.json(
    {
      openapi: "3.1.0",
      info: {
        title: `${APP_NAME} x402 Agentic API`,
        version: "1.1.0",
        description: APP_TAGLINE,
      },
      servers: [{ url: origin }],
      paths: {
        "/api/v1/brand-intel": {
          get: {
            operationId: "getBrandIntelligence",
            summary: "Real-time Brand, Logo, Socials, JSON-LD & Agent Readiness API ($0.05 x402)",
            parameters: [
              {
                name: "domain",
                in: "query",
                required: false,
                schema: { type: "string", default: "stripe.com" },
              },
            ],
            responses: {
              "200": { description: "Structured brand intelligence JSON" },
              "402": { description: `x402 v2 Payment Required ($0.05 USDC/USDT -> ${DEFAULT_PAYOUT_ADDRESS})` },
            },
          },
        },
        "/api/v1/pro-pack": {
          get: {
            operationId: "getAgenticProPack",
            summary: "6-File Agentic Web & x402 Production Bundle Generator ($0.25 x402)",
            parameters: [
              {
                name: "url",
                in: "query",
                required: false,
                schema: { type: "string", default: "https://stripe.com" },
              },
            ],
            responses: {
              "200": { description: "6 deployment-ready files JSON bundle" },
              "402": { description: `x402 v2 Payment Required ($0.25 USDC/USDT -> ${DEFAULT_PAYOUT_ADDRESS})` },
            },
          },
        },
        "/api/audit": {
          get: {
            operationId: "runFreeReadinessAudit",
            summary: "Free 6-Signal Agentic Web Readiness Diagnostic",
            parameters: [
              {
                name: "url",
                in: "query",
                required: true,
                schema: { type: "string" },
              },
            ],
            responses: {
              "200": { description: "0-100 readiness score and diagnostics" },
            },
          },
        },
      },
    },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}
