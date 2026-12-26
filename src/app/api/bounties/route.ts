import { metric } from "@vercel/functions";
import { NextResponse } from "next/server";
import { fetchLivePaidBounties } from "@/lib/bounty-scanner";

export async function GET() {
  const startedAt = performance.now();
  try {
    const bounties = await fetchLivePaidBounties();
    metric("bounties.fetched", bounties.length, { outcome: "success" });
    return NextResponse.json(
      {
        updatedAt: new Date().toISOString(),
        count: bounties.length,
        bounties,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch {
    metric("bounties.fetched", 0, { outcome: "error" });
    return NextResponse.json({ updatedAt: new Date().toISOString(), count: 0, bounties: [] });
  } finally {
    metric("bounties.duration_ms", performance.now() - startedAt);
  }
}
