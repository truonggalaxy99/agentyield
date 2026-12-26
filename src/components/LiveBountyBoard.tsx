import React from "react";
import { ExternalLink, DollarSign, GitPullRequest, Clock } from "lucide-react";
import type { LiveBountyItem } from "@/lib/bounty-scanner";

export default function LiveBountyBoard({ bounties }: { bounties: LiveBountyItem[] }) {
  return (
    <section id="bounties" className="mx-auto mt-20 max-w-6xl px-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30">
            Active Cash Flow Engine • Live GitHub API
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Live Verified USD Open-Source Bounty Radar
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Filtered in real time to strip out $0 badges and mirror spam, resolving directly to
            upstream GitHub issues ranked by Expected Value (Reward × Low Competition).
          </p>
        </div>
        <a
          href="/api/bounties"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-400 hover:text-emerald-300"
        >
          GET /api/bounties (JSON) <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {bounties.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-400">
          Refreshing live GitHub bounty index... Check <code>/api/bounties</code> directly.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bounties.map((b) => (
            <a
              key={b.id}
              href={b.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-5 transition hover:border-emerald-500/50 hover:bg-slate-900/90"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                    <DollarSign className="h-3.5 w-3.5" />
                    {b.rewardUsd} USD
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    EV Score: <strong className="text-amber-300">{b.expectedValueScore}</strong>
                  </span>
                </div>

                <p className="mt-3 font-mono text-xs text-slate-400">{b.id}</p>
                <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-white group-hover:text-emerald-300">
                  {b.title}
                </h3>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <GitPullRequest className="h-3.5 w-3.5 text-slate-500" />
                  {b.comments} comments
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Clock className="h-3.5 w-3.5" /> Claim Issue →
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
