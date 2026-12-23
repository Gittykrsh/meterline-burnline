import Link from "next/link";
import { BurnlineApp } from "@/components/BurnlineApp";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Flame,
  Plus,
} from "lucide-react";

const FAQ = [
  {
    q: "Is my data stored?",
    a: "Only if you choose to save or share a report by entering your email. Your working form stays in your browser's localStorage. Public share links strip your email and company name completely—showing only models, volumes, and savings.",
  },
  {
    q: "How accurate is this?",
    a: "All pricing comes straight from official provider rate cards (checked 2026-12-21 and cross-checked against LiteLLM & OpenRouter) across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Together AI. Actual savings depend on your real cache-hit rate and how many requests qualify as easy to route.",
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
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <Link
            href="/"
            className="btn-tactile flex items-center gap-2.5 rounded-lg"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-sm">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Burnline
            </span>
            <span className="hidden rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
              by Meterline
            </span>
          </Link>
          <nav
            aria-label="Primary"
            className="flex items-center gap-1.5 text-sm sm:gap-2.5"
          >
            <a
              href="#calculator"
              className="btn-tactile rounded-lg px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700"
            >
              Calculator
            </a>
            <Link
              href="/models"
              className="btn-tactile rounded-lg px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700"
            >
              Models
            </Link>
            <Link
              href="/book"
              className="btn-tactile hidden rounded-lg px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700 sm:inline-block"
            >
              Book review
            </Link>
            <a
              href="#faq"
              className="btn-tactile rounded-lg px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700"
            >
              FAQ
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-28 pt-14 sm:px-6 sm:pt-20">
        {/* Hero */}
        <section className="animate-fade-up mb-14 max-w-3xl space-y-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3.5 py-1 text-xs font-semibold text-emerald-800 shadow-sm">
            <span
              className="h-1.5 w-1.5 rounded-full bg-emerald-600"
              aria-hidden="true"
            />
            Built for engineers tired of surprise API bills
          </p>
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem]">
            Stop overpaying for every LLM API call.
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-slate-600">
            Describe your workload in plain English and see exact savings from
            model downgrades, prompt caching, batching, and routing—with zero
            double-counting.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#calculator"
              className="btn-tactile group inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 hover:shadow-md"
            >
              Audit my LLM bill
              <ArrowDown
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <Link
              href="/models"
              className="btn-tactile group inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
            >
              Compare rate cards
              <ArrowRight
                className="h-4 w-4 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <p className="flex items-center gap-1.5 text-sm text-slate-600">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            Email only asked after you see your savings
          </p>
        </section>

        {/* Mocked social proof strip (explicitly labeled as mocked) */}
        <section
          aria-label="Illustrative engineering feedback"
          className="card-lift mb-14 rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-5 hover:border-slate-400"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-slate-700">
              “We didn’t realise our nightly tagging job alone was burning
              $3,200/mo on a frontier model.” —{" "}
              <span className="font-semibold text-slate-900">
                Sample Eng Lead, Series A SaaS
              </span>
            </p>
            <span className="w-fit shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
              Mocked preview
            </span>
          </div>
        </section>

        {/* Main interactive tool */}
        <div id="calculator" className="scroll-mt-24">
          <BurnlineApp />
        </div>

        {/* FAQ (smooth native accordions) */}
        <section
          id="faq"
          className="mt-24 scroll-mt-24 border-t border-slate-200 pt-16"
        >
          <div className="mb-8 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Frequently asked questions
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              How pricing math, privacy, and optional AI intake work.
            </p>
          </div>
          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {FAQ.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/80">
                  <span>{item.q}</span>
                  <Plus
                    className="faq-chevron h-4 w-4 shrink-0 text-slate-500"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-6 pb-6 pt-0.5 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 px-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-slate-900">
              Burnline <span className="font-normal text-slate-500">by Meterline</span>
            </p>
            <p>
              Fictional company created for this assignment · Pricing verified
              2026-12-21 against official provider docs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium text-slate-600">
            <a href="#calculator" className="hover:text-emerald-700">
              Calculator
            </a>
            <Link href="/models" className="hover:text-emerald-700">
              Models
            </Link>
            <Link href="/book" className="hover:text-emerald-700">
              Book review
            </Link>
            <Link href="/models#history" className="hover:text-emerald-700">
              2024–26 History
            </Link>
            <Link href="/models#embed" className="hover:text-emerald-700">
              Embed widget
            </Link>
            <a href="#faq" className="hover:text-emerald-700">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
