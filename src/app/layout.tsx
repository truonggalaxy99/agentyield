import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_TAGLINE, DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_NAME} — Agentic Web Audit, x402 Paid API & Live USD Bounty Radar`,
  description: APP_TAGLINE,
  openGraph: {
    title: `${APP_NAME} — Agentic Web Readiness & x402 Monetization Studio`,
    description: APP_TAGLINE,
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: APP_NAME,
    description: APP_TAGLINE,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: PRO_PACK_PRICE_USD,
      priceCurrency: "USD",
    },
  };

  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[#060911] text-slate-100 antialiased selection:bg-emerald-500/30">
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060911]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-sm font-bold text-emerald-400 ring-1 ring-emerald-500/40">
                402
              </span>
              <div>
                <span className="text-base font-bold tracking-tight text-white">{APP_NAME}</span>
                <span className="ml-2 hidden rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 ring-1 ring-emerald-500/25 sm:inline-block">
                  x402 Live • Base &amp; BSC
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-4 text-xs font-medium text-slate-300 sm:text-sm">
              <Link href="/#scanner" className="hover:text-emerald-400 transition-colors">
                Audit Scanner
              </Link>
              <Link href="/#bounties" className="hover:text-emerald-400 transition-colors">
                USD Bounties
              </Link>
              <Link href="/#playbooks" className="hover:text-emerald-400 transition-colors">
                Playbooks
              </Link>
              <a
                href="/.well-known/agent.json"
                target="_blank"
                rel="noreferrer"
                className="hidden rounded-md border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-xs font-mono text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300 md:inline-block"
              >
                agent.json
              </a>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="mt-20 border-t border-slate-800/80 bg-[#04070d] py-10 text-xs text-slate-400">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold text-slate-200">
                {APP_NAME} — Autonomous Agentic Web &amp; x402 Revenue Infrastructure
              </p>
              <p className="mt-1 text-slate-500">
                Active x402 Settlement Vault:{" "}
                <code className="text-slate-300">{DEFAULT_PAYOUT_ADDRESS}</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-4 font-mono">
              <a href="/llms.txt" className="hover:text-emerald-400">/llms.txt</a>
              <a href="/llms-full.txt" className="hover:text-emerald-400">/llms-full.txt</a>
              <a href="/.well-known/agent.json" className="hover:text-emerald-400">/.well-known/agent.json</a>
              <a href="/sitemap.xml" className="hover:text-emerald-400">/sitemap.xml</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
