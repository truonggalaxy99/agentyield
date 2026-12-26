import { metric } from "@vercel/functions";
import { NextRequest, NextResponse } from "next/server";
import { runAgentReadinessAudit } from "@/lib/scanner";

export async function GET(req: NextRequest) {
  const startedAt = performance.now();
  const targetUrl = req.nextUrl.searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json(
      { error: "Missing required query parameter: ?url=https://example.com" },
      { status: 400 }
    );
  }

  try {
    const { audit } = await runAgentReadinessAudit(targetUrl);
    metric("audit.completed", 1, { outcome: "success", grade: audit.grade });
    return NextResponse.json(audit, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    metric("audit.completed", 1, { outcome: "error" });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to scan target URL." },
      { status: 400 }
    );
  } finally {
    metric("audit.duration_ms", performance.now() - startedAt);
  }
}
