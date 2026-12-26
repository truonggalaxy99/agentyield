import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import AuditStudio from "@/components/AuditStudio";
import { APP_NAME } from "@/lib/config";
import { SEO_PLAYBOOKS } from "@/lib/seo-catalog";

export async function generateStaticParams() {
  return SEO_PLAYBOOKS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const playbook = SEO_PLAYBOOKS.find((p) => p.slug === slug);
  if (!playbook) {
    return { title: APP_NAME };
  }
  return {
    title: `${playbook.title} | ${APP_NAME}`,
    description: playbook.summary,
    keywords: [playbook.intentKeyword, "x402", "llms.txt", "agent.json", "agentic seo"],
  };
}

export default async function PlaybookToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const playbook = SEO_PLAYBOOKS.find((p) => p.slug === slug);
  if (!playbook) notFound();

  const related = SEO_PLAYBOOKS.filter((p) => p.slug !== playbook.slug).slice(0, 3);

  return (
    <div className="pb-16">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-emerald-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {APP_NAME} Hub
        </Link>

        <div className="mt-4">
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            {playbook.category}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            {playbook.headline}
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-slate-300 sm:text-base">{playbook.summary}</p>
        </div>

        <div className="mt-6 grid gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-5 md:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Why Sites Lose Revenue &amp; Citations
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">{playbook.painPoint}</p>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              2026 Implementation Checklist
            </h2>
            <ul className="mt-1.5 space-y-1.5">
              {playbook.checklist.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <AuditStudio initialDomain={playbook.sampleDomain} />

      <div className="mx-auto mt-16 max-w-6xl px-4">
        <h3 className="text-lg font-bold text-white">Related Agentic &amp; x402 Tools</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {related.map((item) => (
            <Link
              key={item.slug}
              href={`/tools/${item.slug}`}
              className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 hover:border-emerald-500/40"
            >
              <p className="text-xs font-semibold text-emerald-400">{item.category}</p>
              <h4 className="mt-1 text-sm font-bold text-white">{item.title}</h4>
              <p className="mt-1 line-clamp-2 text-xs text-slate-400">{item.summary}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
