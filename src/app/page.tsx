import Link from "next/link";
import { BurnlineApp } from "@/components/BurnlineApp";
import { ArrowDown, CheckCircle2, Flame } from "lucide-react";

const FAQ = [
  {
    q: "Is my data stored?",
    a: "Only if you choose to save or share a report by entering your email. Your working form stays in your browser's localStorage. Public share links strip your email and company name completely—showing only models, volumes, and savings.",
  },
  {
    q: "How accurate is this?",
    a: "All pricing comes straight from official provider rate cards (checked 2026-12-21) across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Together AI. Actual savings depend on your real cache-hit rate and how many requests qualify as easy to route.",
  },
  {
    q: "Do you use AI to calculate my bill?",
    a: "No. The optional plain-English intake uses Gemini Flash strictly to fill out the form—and asks you to review inferred numbers first. Every dollar figure and recommendation is pure deterministic TypeScript with zero double-counting.",
  },
  {
    q: "Where does the 20% Meterline discount come from?",
    a: "It's an explicit assumption representing committed-use API capacity sold by Meterline (a fictional company for this assignment). It is shown separately from self-serve savings so you can see exactly what you can save on your own first.",
  },
  {
    q: "What if I'm already on the cheapest model?",
    a: "We tell you plainly. If potential savings are under $50/month, Burnline skips the sales pitch and offers a price-drop alert instead.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Keyboard skip link for accessibility */}
      <a
        href="#calculator"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to calculator
      </a>

      {/* Sticky glass top nav */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-sm">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Burnline
            </span>
            <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
              by Meterline
            </span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2 text-sm">
            <a
              href="#calculator"
              className="rounded-lg px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 hover:text-emerald-700"
            >
              Calculator
            </a>
            <Link
              href="/models"
              className="rounded-lg px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 hover:text-emerald-700"
            >
              Models
            </Link>
            <a
              href="#faq"
              className="rounded-lg px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 hover:text-emerald-700"
            >
              FAQ
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        {/* Hero */}
        <section className="mb-12 max-w-3xl space-y-5">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            Free · No login required · 6 providers, 19 models
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Stop overpaying for every LLM API call.
          </h1>
          <p className="text-lg leading-relaxed text-slate-600">
            Describe your workload in plain English and see exact savings from
            model downgrades, prompt caching, batching, and routing—with zero
            double-counting.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href="#calculator"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              Audit my LLM bill
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
            <span className="flex items-center gap-1.5 text-sm text-slate-600">
              <CheckCircle2
                className="h-4 w-4 text-emerald-700"
                aria-hidden="true"
              />
              Email only asked after you see your savings
            </span>
          </div>
        </section>

        {/* Mocked social proof strip (explicitly labeled as mocked) */}
        <section
          aria-label="Illustrative engineering feedback"
          className="mb-12 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700">
              “We didn’t realise our nightly tagging job alone was burning
              $3,200/mo on a frontier model.” —{" "}
              <span className="font-medium text-slate-900">
                Sample Eng Lead, Series A SaaS
              </span>
            </p>
            <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Mocked preview
            </span>
          </div>
        </section>

        {/* Main interactive tool */}
        <div id="calculator" className="scroll-mt-8">
          <BurnlineApp />
        </div>

        {/* FAQ */}
        <section id="faq" className="mt-20 border-t border-slate-200 pt-14">
          <h2 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">
            Frequently asked questions
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {FAQ.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.q}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <p>
            <strong>Burnline</strong> by Meterline (fictional company created
            for this assignment).
          </p>
          <p>Pricing last verified 2026-12-21 against official provider docs.</p>
        </div>
      </footer>
    </div>
  );
}
