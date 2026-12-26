import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Code2, Flame } from "lucide-react";
import { HistoricalPricingSection } from "@/components/HistoricalPricingSection";
import { ModelsExplorer } from "@/components/ModelsExplorer";
import { OfficialDatasetsCard } from "@/components/OfficialDatasetsCard";
import { WildChatBenchmarkCard } from "@/components/WildChatBenchmarkCard";
import { PRICING_CHECKED_DATE } from "@/lib/models";

export const metadata: Metadata = {
  title: "LLM Pricing & Quality Tiers — Burnline",
  description:
    "Compare 19 current LLM API models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Together AI (Llama), with official source links.",
};

export default function ModelsPage() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined;
  const siteUrl =
    configuredUrl && !configuredUrl.includes("localhost")
      ? configuredUrl
      : vercelProdUrl || configuredUrl || "https://meterline-burnline.vercel.app";
  const embedSnippet = `<script src="${siteUrl}/embed.js" data-model="gpt-6.3-astra" data-requests="40000" data-in="2800" data-out="450"></script>`;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <Link href="/" className="btn-tactile flex items-center gap-2.5 rounded-lg text-slate-900">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-sm">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight">Burnline</span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-1.5 text-sm sm:gap-2">
            <Link
              href="/"
              className="btn-tactile rounded-lg px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700"
            >
              Calculator
            </Link>
            <Link
              href="/models"
              className="btn-tactile rounded-lg bg-emerald-50 px-3.5 py-1.5 font-semibold text-emerald-800"
            >
              Models
            </Link>
            <Link
              href="/book"
              className="btn-tactile hidden rounded-lg px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700 sm:inline-block"
            >
              Book review
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-5 pb-24 pt-12 sm:px-6 sm:pt-14">
        <div className="space-y-4">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 rounded-md py-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            Back to calculator
          </Link>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Model Rate Card &amp; Quality Tiers
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
              All 19 model rates used in the calculator, checked against
              official provider pricing pages on{" "}
              <span className="font-mono font-medium text-slate-900">
                {PRICING_CHECKED_DATE}
              </span>
              . Click any column header to sort or switch tasks to compare
              quality tiers.
            </p>
          </div>
        </div>

        <ModelsExplorer />

        <OfficialDatasetsCard />

        <WildChatBenchmarkCard />

        <HistoricalPricingSection />

        {/* Bonus: Embeddable widget snippet */}
        <section
          id="embed"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-3 flex items-center gap-2">
            <Code2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">
              Embed Burnline in your blog post or docs
            </h2>
          </div>
          <p className="mb-3 text-sm text-slate-600">
            Drop this single script tag into any HTML page or Markdown post to
            render a live, interactive mini cost estimator pre-filled with your
            example workload:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-emerald-300">
            <code>{embedSnippet}</code>
          </pre>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
            <Link
              href="/embed?model=gpt-6.3-astra&requests=40000&in=2800&out=450"
              className="font-semibold text-emerald-700 hover:underline"
            >
              Preview widget →
            </Link>
            <span className="text-slate-500">
              Attributes: <code>data-model</code>, <code>data-requests</code>,{" "}
              <code>data-in</code>, <code>data-out</code>
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
