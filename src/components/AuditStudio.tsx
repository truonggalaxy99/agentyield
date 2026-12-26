"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Lock,
  Unlock,
  Copy,
  Check,
  Download,
  ExternalLink,
  Terminal,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  DEFAULT_PAYOUT_ADDRESS,
  PARTNER_RECOMMENDATIONS,
  PRO_PACK_PRICE_USD,
  SUPPORTED_CHAINS,
} from "@/lib/config";
import type { AuditResult, ProPackArtifacts } from "@/lib/scanner";

interface Props {
  initialDomain?: string;
}

export default function AuditStudio({ initialDomain = "vercel.com" }: Props) {
  const [urlInput, setUrlInput] = useState(initialDomain);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditResult | null>(null);

  // x402 Payment Unlock State
  const [selectedChain, setSelectedChain] = useState<"base" | "bsc">("base");
  const [txHashInput, setTxHashInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [unlockedArtifacts, setUnlockedArtifacts] = useState<ProPackArtifacts | null>(null);
  const [activeTab, setActiveTab] = useState<keyof ProPackArtifacts>("llms.txt");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleRunAudit(e?: React.FormEvent, overrideDomain?: string) {
    if (e) e.preventDefault();
    const target = (overrideDomain ?? urlInput).trim();
    if (!target) return;

    setLoading(true);
    setError(null);
    setUnlockedArtifacts(null);
    setVerifyError(null);

    try {
      const res = await fetch(`/api/audit?url=${encodeURIComponent(target)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Scan failed");
      }
      setAudit(data as AuditResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to scan target URL");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyAndUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!audit || !txHashInput.trim()) return;

    setVerifying(true);
    setVerifyError(null);

    try {
      const res = await fetch(
        `/api/v1/pro-pack?url=${encodeURIComponent(audit.targetUrl)}&chain=${selectedChain}&txHash=${encodeURIComponent(txHashInput.trim())}`
      );
      const data = await res.json();
      if (!res.ok || !data.unlocked) {
        throw new Error(
          data?.verification?.reason || data?.error || "On-chain payment verification failed."
        );
      }
      setUnlockedArtifacts(data.artifacts as ProPackArtifacts);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Verification error");
    } finally {
      setVerifying(false);
    }
  }

  function copyText(key: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  function downloadFile(filename: string, content: string) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.replace(/\//g, "_");
    a.click();
    URL.revokeObjectURL(url);
  }

  const chainInfo = SUPPORTED_CHAINS[selectedChain];
  const failedIds = new Set((audit?.checks || []).filter((c) => !c.passed).map((c) => c.id));
  const contextualPartners = PARTNER_RECOMMENDATIONS.filter(
    (p) => !audit || failedIds.has(p.triggerCheckId)
  ).slice(0, 2);

  return (
    <section id="scanner" className="mx-auto max-w-6xl px-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-2xl shadow-emerald-950/20 sm:p-8">
        <form onSubmit={(e) => handleRunAudit(e)} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Enter any domain or URL (e.g. stripe.com, linear.app, your-saas.com)"
            className="flex-1 rounded-xl border border-slate-700 bg-[#070b14] px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Scanning 6 Signals..." : "Run Free Agent Audit"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>Quick presets:</span>
          {["vercel.com", "stripe.com", "linear.app", "cloudflare.com"].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setUrlInput(preset);
                handleRunAudit(undefined, preset);
              }}
              className="cursor-pointer rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
            >
              {preset}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {audit && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Left Column: Score + 6 Checks */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#070b14] p-5">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    Target Inspected • {audit.latencyMs}ms TTFB
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-white">{audit.hostname}</h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                    {audit.metadata.description}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-3xl font-extrabold text-emerald-400">
                      {audit.totalScore}
                      <span className="text-base font-normal text-slate-500">/100</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-300">
                      Grade {audit.grade}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {audit.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="rounded-xl border border-slate-800/90 bg-[#070b14]/90 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        {chk.passed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                        )}
                        <div>
                          <p className="text-sm font-semibold text-slate-100">{chk.label}</p>
                          <p className="mt-0.5 text-xs text-slate-400">{chk.detail}</p>
                          {!chk.passed && (
                            <p className="mt-1.5 text-xs text-emerald-300/90">
                              Fix: {chk.recommendation}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs text-slate-300">
                        {chk.score}/{chk.maxScore}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Contextual Infrastructure Recommendations */}
              {contextualPartners.length > 0 && (
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  {contextualPartners.map((partner) => (
                    <a
                      key={partner.id}
                      href={partner.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-emerald-500/40"
                    >
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                        {partner.tag}
                      </span>
                      <h4 className="mt-2 text-sm font-semibold text-white group-hover:text-emerald-300">
                        {partner.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400">{partner.description}</p>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                        {partner.cta} <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: x402 Auto-Generated Pro Pack Gate */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-emerald-500/30 bg-[#070b14] p-5">
                {!unlockedArtifacts ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                        <Lock className="h-3.5 w-3.5" /> x402 Production Bundle
                      </span>
                      <span className="font-mono text-lg font-bold text-white">
                        ${PRO_PACK_PRICE_USD} <span className="text-xs text-slate-400">USD</span>
                      </span>
                    </div>

                    <h4 className="mt-3 text-base font-bold text-white">
                      Unlock All 6 Tailored Agentic Files for {audit.hostname}
                    </h4>
                    <p className="mt-1 text-xs text-slate-400">
                      Generated specifically from {audit.hostname}&apos;s live metadata &amp; routes:
                      <code className="ml-1 text-slate-300">
                        llms.txt, llms-full.txt, robots.txt, .well-known/agent.json,
                        x402-middleware.ts, schema-jsonld.html
                      </code>
                    </p>

                    <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
                      <pre className="overflow-x-auto whitespace-pre-wrap">
                        {audit.previewLlmsTxt}
                      </pre>
                    </div>

                    {/* Network Switcher */}
                    <div className="mt-4">
                      <label className="text-xs font-semibold text-slate-300">
                        1. Select Low-Fee Settlement Rail (${PRO_PACK_PRICE_USD})
                      </label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        {(["base", "bsc"] as const).map((net) => (
                          <button
                            key={net}
                            type="button"
                            onClick={() => setSelectedChain(net)}
                            className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition ${
                              selectedChain === net
                                ? "border-emerald-500 bg-emerald-500/15 text-white"
                                : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700"
                            }`}
                          >
                            <div className="font-semibold">{SUPPORTED_CHAINS[net].name}</div>
                            <div className="text-[11px] text-emerald-300">
                              {SUPPORTED_CHAINS[net].tokens[0].humanAmount}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Recipient Address */}
                    <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Send {chainInfo.tokens[0].humanAmount} ({chainInfo.name}) to:</span>
                        <button
                          type="button"
                          onClick={() => copyText("wallet", DEFAULT_PAYOUT_ADDRESS)}
                          className="inline-flex cursor-pointer items-center gap-1 text-emerald-400 hover:text-emerald-300"
                        >
                          {copiedKey === "wallet" ? (
                            <>
                              <Check className="h-3 w-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1 break-all font-mono text-xs text-slate-200">
                        {DEFAULT_PAYOUT_ADDRESS}
                      </p>
                    </div>

                    {/* On-Chain TxHash Verifier */}
                    <form onSubmit={handleVerifyAndUnlock} className="mt-3 space-y-2.5">
                      <label className="block text-xs font-semibold text-slate-300">
                        2. Paste Transaction Hash for Instant On-Chain Unlock
                      </label>
                      <input
                        type="text"
                        value={txHashInput}
                        onChange={(e) => setTxHashInput(e.target.value)}
                        placeholder="0x..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={verifying || !txHashInput.trim()}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        {verifying
                          ? "Verifying On-Chain Receipt via RPC..."
                          : "Verify Tx & Unlock 6-File Bundle"}
                      </button>
                    </form>

                    {verifyError && (
                      <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
                        {verifyError}
                      </p>
                    )}

                    {/* Autonomous Agent x402 CLI Call */}
                    <div className="mt-4 border-t border-slate-800 pt-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                        <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                        Autonomous AI Agent x402 Endpoint:
                      </div>
                      <code className="mt-1 block overflow-x-auto rounded bg-slate-950 p-2 font-mono text-[11px] text-emerald-300">
                        curl -i &quot;/api/v1/pro-pack?url={encodeURIComponent(audit.origin)}&quot;
                      </code>
                    </div>
                  </>
                ) : (
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                        <Unlock className="h-3.5 w-3.5" /> Verified On-Chain • Unlocked
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(Object.keys(unlockedArtifacts) as (keyof ProPackArtifacts)[]).map(
                        (fname) => (
                          <button
                            key={fname}
                            type="button"
                            onClick={() => setActiveTab(fname)}
                            className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] ${
                              activeTab === fname
                                ? "bg-emerald-500 text-slate-950 font-bold"
                                : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            {fname}
                          </button>
                        )
                      )}
                    </div>

                    <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-emerald-400">
                          {activeTab}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              copyText(activeTab, unlockedArtifacts[activeTab])
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                          >
                            <Copy className="h-3 w-3" />
                            {copiedKey === activeTab ? "Copied" : "Copy"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadFile(activeTab, unlockedArtifacts[activeTab])
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded bg-emerald-500/20 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-500/30"
                          >
                            <Download className="h-3 w-3" /> Download
                          </button>
                        </div>
                      </div>
                      <pre className="max-h-80 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-slate-300">
                        {unlockedArtifacts[activeTab]}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {!audit && !loading && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/70 bg-[#070b14]/60 px-4 py-3 text-xs text-slate-400">
            <span>
              Checks <code className="text-slate-300">/llms.txt</code>,{" "}
              <code className="text-slate-300">/.well-known/agent.json</code>, AI crawler{" "}
              <code className="text-slate-300">/robots.txt</code>, JSON-LD, TTFB &amp;{" "}
              <code className="text-emerald-400">HTTP 402 (x402)</code> monetization headers.
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
              Try a free live scan above <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
