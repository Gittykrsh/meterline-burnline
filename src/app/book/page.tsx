import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";
import { BookDemoClient } from "@/components/BookDemoClient";

export const metadata: Metadata = {
  title: "Book a 15-min LLM Cost Review — Meterline",
  description:
    "Schedule a 15-minute walkthrough of your Burnline report with Meterline to capture committed-use capacity savings.",
};

interface BookPageProps {
  searchParams: Promise<{ report?: string }>;
}

export default async function BookPage({ searchParams }: BookPageProps) {
  const { report } = await searchParams;
  const safeReportId =
    report && /^[a-zA-Z0-9_-]{6,32}$/.test(report) ? report : undefined;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="btn-tactile flex items-center gap-2 rounded-lg">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-sm">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Burnline
            </span>
          </Link>
          <Link
            href="/"
            className="btn-tactile rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700"
          >
            Back to calculator
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-20 pt-10 sm:px-6">
        <div>
          <Link
            href="/#calculator"
            className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to cost breakdown
          </Link>
          <p className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-800">
            High-savings workload review
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            Book a 15-minute review with Meterline
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Walk through your Burnline savings breakdown, routing splits, and
            how committed-use capacity applies an additional flat 20% discount
            on top of your self-serve changes.
          </p>
        </div>

        <BookDemoClient reportId={safeReportId} />
      </main>
    </div>
  );
}
