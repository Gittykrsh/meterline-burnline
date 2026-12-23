import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Flame, Lock } from "lucide-react";
import { ResultsView } from "@/components/ResultsView";
import { ShareButtons } from "@/components/ShareButtons";
import { getPublicReportById } from "@/lib/db";
import { formatCurrency, formatPercent } from "@/lib/format";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReportById(id);
  if (!report) {
    return {
      title: "Report not found — Burnline",
    };
  }

  const annual = formatCurrency(report.summary.totalAnnualSavings);
  const monthly = formatCurrency(report.summary.totalMonthlySavings);
  const pct = formatPercent(report.summary.savingsPercent);

  const title =
    report.summary.tier === "low"
      ? "Already-efficient LLM stack — Burnline Cost Audit"
      : `${annual}/yr in LLM savings found — Burnline Report`;

  const description =
    report.summary.tier === "low"
      ? `Checked across ${report.workload.length} workload line(s). Potential savings under $50/mo — no fluff.`
      : `Potential savings of ${monthly}/mo (${pct} reduction) across ${report.workload.length} LLM workload line(s). View the full deterministic breakdown.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      siteName: "Burnline by Meterline",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedReportPage({ params }: PageProps) {
  const { id } = await params;
  const report = await getPublicReportById(id);
  if (!report) {
    notFound();
  }

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(new Date(report.createdAt));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <Link
            href="/"
            className="btn-tactile flex items-center gap-2.5 rounded-lg text-slate-900 hover:text-emerald-700"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-sm">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight">Burnline</span>
          </Link>
          <Link
            href="/"
            className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
          >
            Audit your own stack
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-24 pt-12 sm:px-6 sm:pt-14">
        <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <Link
              href="/"
              className="group inline-flex items-center gap-1.5 rounded-md py-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              Run a new calculation
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Shared LLM Cost Audit
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Report #{report.id} · Created {formattedDate} ·{" "}
                {report.workload.length} workload line(s)
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <ShareButtons
              sharePath={`/r/${report.id}`}
              headlineText={
                report.summary.tier === "low"
                  ? "Checked our LLM stack on Burnline — already well-optimized (under $50/mo left to save)."
                  : `Audited an LLM stack on Burnline: ${formatCurrency(report.summary.totalAnnualSavings)}/yr in deterministic savings (${formatPercent(report.summary.savingsPercent)} cut).`
              }
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Email &amp; company name stripped
            </span>
          </div>
        </div>

        <ResultsView summary={report.summary} isPublicShare reportId={report.id} />

        {/* Growth loop CTA */}
        <section className="card-lift mt-14 rounded-2xl border border-slate-200 bg-white p-9 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Wonder how much your LLM stack is overspending?
          </h2>
          <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600">
            Run a free, instant audit in under 60 seconds. Compare 19 models
            across 6 providers—no signup required.
          </p>
          <Link
            href="/"
            className="btn-tactile mt-6 inline-flex items-center justify-center rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
          >
            Calculate my savings →
          </Link>
        </section>
      </main>
    </div>
  );
}
