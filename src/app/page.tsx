import Link from "next/link";
import { Cpu, Coins, Globe, ArrowUpRight } from "lucide-react";
import AuditStudio from "@/components/AuditStudio";
import LiveBountyBoard from "@/components/LiveBountyBoard";
import { fetchLivePaidBounties } from "@/lib/bounty-scanner";
import { PRO_PACK_PRICE_USD } from "@/lib/config";
import { SEO_PLAYBOOKS } from "@/lib/seo-catalog";

export default async function HomePage() {
  const bounties = await fetchLivePaidBounties().catch(() => []);

  return (
    <div className="pb-16">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-8 text-center sm:pt-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
          <span>HTTP 402 (x402) Machine-Payable API</span>
          <span className="text-slate-500">•</span>
          <span>Instant On-Chain USDC &amp; USDT Settlement</span>
        </div>

        <h1 className="mx-auto mt-5 max-w-4xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          Make Any Website &amp; API{" "}
          <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Discoverable &amp; Payable
          </span>{" "}
          by Autonomous AI Agents
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-400 sm:text-base">
          Inspect 6 real-time Agentic Web signals (<code>/llms.txt</code>,{" "}
          <code>/.well-known/agent.json</code>, AI crawler rules, JSON-LD, edge TTFB &amp;{" "}
          <code>x402</code> headers) — and generate a complete deployment bundle unlocked via
          on-chain micropayments (${PRO_PACK_PRICE_USD} USDC/USDT).
        </p>

        <div className="mx-auto mt-7 grid max-w-3xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/40 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Globe className="h-4 w-4" /> Free 6-Signal Audit
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Live server-side HTTP inspection with actionable fixes in under 3 seconds.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/40 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
              <Cpu className="h-4 w-4" /> Native x402 Protocol
            </div>
            <p className="mt-1 text-xs text-slate-400">
              AI agents &amp; devs buy the 6-file bundle directly via HTTP 402 on Base or BSC.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/40 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
              <Coins className="h-4 w-4" /> Live USD Bounty Radar
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Tracks funded open-source GitHub bounties ranked by expected USD return.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Scanner & x402 Checkout */}
      <AuditStudio initialDomain="vercel.com" />

      {/* Live GitHub Paid Bounty Board */}
      <LiveBountyBoard bounties={bounties} />

      {/* Programmatic SEO Playbooks Directory */}
      <section id="playbooks" className="mx-auto mt-20 max-w-6xl px-4">
        <div>
          <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/30">
            Programmatic Implementation Hub
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Agentic SEO, A2A &amp; x402 Monetization Playbooks
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Step-by-step technical guides and pre-configured scanners for every modern stack.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SEO_PLAYBOOKS.map((item) => (
            <Link
              key={item.slug}
              href={`/tools/${item.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-5 transition hover:border-cyan-500/50 hover:bg-slate-900/80"
            >
              <div>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  {item.category}
                </span>
                <h3 className="mt-2.5 text-base font-bold text-white group-hover:text-cyan-300">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.summary}</p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                Open Scanner &amp; Blueprint <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
