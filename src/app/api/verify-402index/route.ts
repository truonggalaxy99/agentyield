import { NextResponse } from "next/server";

export async function GET() {
  return new NextResponse(
    "68711c8b876a27cfd25e30f6c1ff882cb3f1f006d93f37d98d6ed271795b1501",
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    }
  );
}
