import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Info,
} from "lucide-react";
import {
  formatCompactNumber,
  formatCurrency,
  formatPercent,
} from "@/lib/format";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/models";
import type { WorkloadSummary } from "@/lib/types";
import { LeverChart } from "./LeverChart";

interface ResultsViewProps {
  summary: WorkloadSummary;
  isPublicShare?: boolean;
  reportId?: string;
}

export function ResultsView({
  summary,
  isPublicShare = false,
  reportId,
}: ResultsViewProps) {
  const rawBookingUrl = process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL?.trim();
  const baseBookingUrl =
    !rawBookingUrl || rawBookingUrl.includes("cal.com/meterline-demo")
      ? "/book"
      : rawBookingUrl;
  const bookingUrl =
    baseBookingUrl === "/book" && reportId
      ? `/book?report=${encodeURIComponent(reportId)}`
      : baseBookingUrl;
  const isExternalBooking = /^https?:\/\//i.test(bookingUrl);

  const afterPct =
    summary.currentMonthlyCost > 0
      ? Math.max(
          2,
          Math.min(
            100,
            (summary.meterlineMonthlyCost / summary.currentMonthlyCost) * 100,
          ),
        )
      : 0;
  const selfServePct =
    summary.currentMonthlyCost > 0
      ? Math.max(
          2,
          Math.min(
            100,
            (summary.optimizedMonthlyCost / summary.currentMonthlyCost) * 100,
          ),
        )
      : 0;

  return (
    <div className="space-y-9">
      {/* Headline metrics */}
      <section
        aria-label="Cost optimization headline summary"
        className="space-y-5"
      >
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="card-lift rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Current monthly spend
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
              {formatCurrency(summary.currentMonthlyCost)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Published list prices · verified {summary.pricingCheckedDate}
            </p>
          </div>

          <div className="card-lift rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Optimised monthly spend
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
              {formatCurrency(summary.meterlineMonthlyCost)}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {formatCurrency(summary.optimizedMonthlyCost)} self-serve · incl.
              20% Meterline discount
            </p>
          </div>

          <div className="card-lift rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Potential annual savings
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-emerald-800 tabular-nums sm:text-4xl">
              {formatCurrency(summary.totalAnnualSavings)}
            </p>
            <p className="mt-1 text-xs font-medium text-emerald-900 tabular-nums">
              {formatCurrency(summary.totalMonthlySavings)}/mo (
              {formatPercent(summary.savingsPercent)} reduction)
            </p>
          </div>
        </div>

        {/* Visual Before vs After comparison card (screenshot-ready) */}
        <div className="card-lift rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wide text-slate-600">
              Monthly bill comparison
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
                Current
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600" aria-hidden="true" />
                Self-serve ({formatCurrency(summary.selfServeMonthlySavings)} saved)
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" aria-hidden="true" />
                + Meterline 20% ({formatCurrency(summary.levers.committedCapacity)} more)
              </span>
            </div>
          </div>

          <div className="space-y-2.5 font-mono text-xs tabular-nums">
            <div className="flex items-center gap-3">
              <span className="w-24 shrink-0 font-sans font-medium text-slate-600">
                Today
              </span>
              <div className="h-5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-full rounded-full bg-slate-300" />
              </div>
              <span className="w-20 shrink-0 text-right font-semibold text-slate-900">
                {formatCurrency(summary.currentMonthlyCost)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-24 shrink-0 font-sans font-medium text-slate-600">
                Self-serve
              </span>
              <div className="h-5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-500 ease-out"
                  style={{ width: `${selfServePct}%` }}
                />
              </div>
              <span className="w-20 shrink-0 text-right font-semibold text-slate-900">
                {formatCurrency(summary.optimizedMonthlyCost)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-24 shrink-0 font-sans font-semibold text-emerald-800">
                w/ Meterline
              </span>
              <div className="h-5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-700 transition-all duration-500 ease-out"
                  style={{ width: `${afterPct}%` }}
                />
              </div>
              <span className="w-20 shrink-0 text-right font-bold text-emerald-800">
                {formatCurrency(summary.meterlineMonthlyCost)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tier-specific callout: >$1,000/mo or <$50/mo */}
      {summary.tier === "high" && (
        <section className="card-lift rounded-2xl border border-emerald-700 bg-slate-900 p-7 text-white shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                High-savings workload ·{" "}
                {formatCurrency(summary.totalMonthlySavings)}/mo opportunity
              </p>
              <h2 className="text-xl font-semibold">
                Capture the extra{" "}
                {formatCurrency(summary.levers.committedCapacity)}/mo with
                Meterline
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                You can pocket{" "}
                <strong className="text-white">
                  {formatCurrency(summary.selfServeMonthlySavings)}/mo
                </strong>{" "}
                with self-serve changes today. Meterline’s routing gateway and
                committed-use capacity layer an assumed flat 20% off remaining
                spend—without negotiating separate enterprise commits.
              </p>
            </div>
            <a
              href={bookingUrl}
              target={isExternalBooking ? "_blank" : undefined}
              rel={isExternalBooking ? "noreferrer" : undefined}
              className="btn-tactile inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm hover:bg-emerald-400"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Book a 15-min review
            </a>
          </div>
        </section>
      )}

      {summary.tier === "low" && (
        <section className="card-lift rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">
                You’re already well-optimized — we won’t invent savings
              </h2>
              <p className="text-sm text-slate-600">
                Total monthly savings here are under $50/mo (
                {formatCurrency(summary.totalMonthlySavings)}/mo). Migrating
                models probably isn’t worth your engineering time right now.{" "}
                {isPublicShare
                  ? "Re-check whenever providers cut list prices."
                  : "Sign up below to get alerted when prices drop for your stack."}
              </p>
              {!isPublicShare && (
                <a
                  href="#save-report-heading"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Notify me when prices drop →
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Lever contribution chart */}
      <LeverChart
        currentMonthlyCost={summary.currentMonthlyCost}
        levers={summary.levers}
        cacheHitRate={summary.appliedOptions?.cacheHitRate}
      />

      {/* Explicit waterfall running balance so zero double-counting is auditable */}
      <section
        aria-label="Running balance after each lever"
        className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Audit trail — running monthly bill step by step
        </p>
        <ol className="flex min-w-[680px] items-center justify-between gap-2 font-mono text-xs tabular-nums">
          {[
            { label: "Baseline", value: summary.currentMonthlyCost, tone: "text-slate-900" },
            { label: "1. Downgrade", value: summary.afterDowngradeCost, tone: "text-slate-800" },
            { label: "2. Caching", value: summary.afterCachingCost, tone: "text-slate-800" },
            { label: "3. Batch API", value: summary.afterBatchCost, tone: "text-slate-800" },
            { label: "4. Routing", value: summary.afterRoutingCost, tone: "text-slate-800" },
            { label: "5. Meterline −20%", value: summary.meterlineMonthlyCost, tone: "text-emerald-700 font-bold" },
          ].map((step, i, arr) => (
            <li key={step.label} className="flex flex-1 items-center gap-2">
              <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                <span className="block font-sans text-[11px] font-medium text-slate-500">
                  {step.label}
                </span>
                <span className={`mt-0.5 block text-sm font-semibold ${step.tone}`}>
                  {formatCurrency(step.value)}
                </span>
              </div>
              {i < arr.length - 1 && (
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Per-line breakdowns + top 3 model options */}
      <section aria-labelledby="breakdown-heading" className="space-y-5">
        <h2
          id="breakdown-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Per-line breakdown &amp; top 3 alternatives
        </h2>

        {summary.lines.map((item) => {
          const modelChanged = item.recommendedModel.id !== item.currentModel.id;
          return (
            <article
              key={item.line.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              {/* Header row */}
              <div className="border-b border-slate-100 bg-slate-50/70 p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {item.line.label}
                      </h3>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                        {TASK_LABELS[item.line.taskType]}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                        {QUALITY_LABELS[item.line.qualityRequirement]}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                      {formatCompactNumber(item.line.requestsPerMonth)} req/mo ·{" "}
                      {formatCompactNumber(item.line.avgInputTokens)} in /{" "}
                      {formatCompactNumber(item.line.avgOutputTokens)} out ·{" "}
                      {Math.round(item.line.repeatedPrefixShare * 100)}% cached
                      prefix · {Math.round(item.line.batchableShare * 100)}%
                      batchable
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-sm tabular-nums">
                    <span className="rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                      {item.currentModel.name}:{" "}
                      {formatCurrency(item.currentMonthlyCost)}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <span className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white">
                      {modelChanged
                        ? item.recommendedModel.name
                        : "Keep + tune"}
                      : {formatCurrency(item.meterlineMonthlyCost)}
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-800">{item.reason}</p>
              </div>

              {/* Compact lever step trace */}
              <div className="grid grid-cols-2 divide-y divide-slate-100 border-b border-slate-100 sm:grid-cols-5 sm:divide-x sm:divide-y-0">
                {[
                  { label: "Downgrade", value: item.levers.downgrade },
                  { label: "Caching", value: item.levers.caching },
                  { label: "Batch API", value: item.levers.batch },
                  { label: "Routing", value: item.levers.routing },
                  {
                    label: "Meterline 20%",
                    value: item.levers.committedCapacity,
                  },
                ].map((step) => (
                  <div key={step.label} className="px-4 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      {step.label}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {step.value > 0 ? `-${formatCurrency(step.value)}` : "$0"}
                    </p>
                  </div>
                ))}
              </div>

              {/* Top 3 model comparison table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-2.5 font-medium">Top 3 models</th>
                      <th className="px-4 py-2.5 font-medium">Quality tier</th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        List cost / mo
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        vs. current
                      </th>
                      <th className="px-5 py-2.5 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {item.topOptions.map((opt) => (
                      <tr
                        key={opt.model.id}
                        className={opt.isRecommended ? "bg-emerald-50/60" : ""}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900">
                              {opt.model.name}
                            </span>
                            {opt.isRecommended && (
                              <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                                Pick
                              </span>
                            )}
                          </div>
                          <a
                            href={opt.model.pricingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700"
                          >
                            {opt.model.providerLabel} · ${opt.model.inputPer1M}/
                            ${opt.model.outputPer1M}
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <span className="whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                            {opt.qualityLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(opt.monthlyCostAtList)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                          {opt.deltaVsCurrent < -0.01 ? (
                            <span className="font-semibold text-emerald-700">
                              {formatCurrency(opt.deltaVsCurrent)}
                            </span>
                          ) : opt.deltaVsCurrent > 0.01 ? (
                            <span className="text-slate-500">
                              +{formatCurrency(opt.deltaVsCurrent)}
                            </span>
                          ) : (
                            <span className="text-slate-500">Baseline</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Assumptions & caveats */}
              <div className="space-y-1 border-t border-slate-100 bg-slate-50/40 px-5 py-3 text-xs text-slate-600">
                <p className="flex items-start gap-1.5">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Routing:</strong> {item.routingReason}
                  </span>
                </p>
                {item.notes.map((note) => (
                  <p key={note} className="pl-5 text-slate-500">
                    • {note}
                  </p>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      {/* Collapsible methodology & verified sources */}
      <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">
          Methodology &amp; official provider pricing sources (verified{" "}
          {summary.pricingCheckedDate})
        </summary>
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-600">
          <p>
            Every figure runs in deterministic TypeScript with zero LLM calls in
            the math path. Levers apply strictly in order:{" "}
            <strong>
              Model downgrade → Prompt caching → Batch API (24h) → Smart routing
              → Meterline committed capacity (−20%)
            </strong>
            . Caching and batching are computed strictly on the post-downgrade
            model, and providers without caching or batch tiers receive $0 for
            those levers.
          </p>
          <p>
            <strong>Caching model:</strong> Uses a{" "}
            {Math.round((summary.appliedOptions?.cacheHitRate ?? 0.95) * 100)}%
            hit rate on the repeated prefix share (remainder billed at the
            provider’s cache write rate), and only activates when prefix tokens
            clear the provider’s minimum threshold.{" "}
            {summary.appliedOptions?.deepseekOffPeak
              ? "DeepSeek off-peak rates (−50%) enabled."
              : "DeepSeek peak rates modelled conservatively."}{" "}
            Routing split scale:{" "}
            {summary.appliedOptions?.routingMultiplier ?? 1}×.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { name: "OpenAI", url: "https://developers.openai.com/api/docs/pricing" },
              { name: "Anthropic", url: "https://platform.claude.com/docs/en/about-claude/pricing" },
              { name: "Google Gemini", url: "https://cloud.google.com/model-garden/pricing" },
              { name: "Mistral", url: "https://docs.mistral.ai/inference/pricing" },
              { name: "DeepSeek", url: "https://api-docs.deepseek.com/quick_start/pricing" },
              { name: "Together AI", url: "https://docs.together.ai/docs/serverless/models" },
            ].map((src) => (
              <a
                key={src.name}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
              >
                {src.name}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </details>

      {/* Methodology footer */}
      <p className="text-center text-xs text-slate-500">
        All calculations run in deterministic TypeScript from official published
        rate cards checked {summary.pricingCheckedDate}. Meterline’s 20%
        committed capacity discount is an explicit assumption applied only to
        remaining spend after self-serve levers.
      </p>
    </div>
  );
}
