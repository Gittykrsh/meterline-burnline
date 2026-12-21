"use client";

import { useMemo, useState } from "react";
import { Download, ExternalLink, TrendingDown } from "lucide-react";
import { HISTORICAL_PRICING_2024_2026 } from "@/data/historical-pricing";
import { PROVIDERS, PROVIDER_LABELS } from "@/lib/models";
import type { ModelSizeTier } from "@/lib/types";

const TIER_TABS: Array<{ id: ModelSizeTier; label: string }> = [
  { id: "flagship", label: "Flagship" },
  { id: "mid", label: "Mid-tier" },
  { id: "small", label: "Small / Fast" },
];

const YEAR_STYLE: Record<2024 | 2025 | 2026, string> = {
  2024: "bg-slate-300",
  2025: "bg-teal-600",
  2026: "bg-emerald-700",
};

export function HistoricalPricingSection() {
  const [tier, setTier] = useState<ModelSizeTier>("flagship");

  const rowsForTier = useMemo(
    () => HISTORICAL_PRICING_2024_2026.filter((r) => r.tier === tier),
    [tier],
  );

  const grouped = useMemo(() => {
    return PROVIDERS.map((provider) => {
      const entries = rowsForTier.filter((r) => r.provider === provider);
      return {
        provider,
        label: PROVIDER_LABELS[provider],
        y2024: entries.find((e) => e.year === 2024),
        y2025: entries.find((e) => e.year === 2025),
        y2026: entries.find((e) => e.year === 2026),
      };
    }).filter((g) => g.y2024 || g.y2025 || g.y2026);
  }, [rowsForTier]);

  const maxBlended = useMemo(
    () => Math.max(...rowsForTier.map((r) => r.blendedPer1M), 0.1),
    [rowsForTier],
  );

  return (
    <section
      id="history"
      aria-labelledby="history-heading"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <TrendingDown
              className="h-5 w-5 text-emerald-700"
              aria-hidden="true"
            />
            <h2
              id="history-heading"
              className="text-xl font-bold tracking-tight text-slate-900"
            >
              3-Year Real Pricing Dataset (2024–2026)
            </h2>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Published API prices per 1M blended tokens (75% input / 25% output).
            This shows why picking one model at launch and never revisiting it
            gets expensive fast. Live calculations always use{" "}
            <strong>2026</strong> rates.
          </p>
        </div>

        <a
          href="/data/llm-pricing-history-2024-2026.csv"
          download
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download CSV (2024–2026)
        </a>
      </div>

      {/* Tier selector + legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {TIER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTier(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tier === tab.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          {([2024, 2025, 2026] as const).map((y) => (
            <span key={y} className="inline-flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${YEAR_STYLE[y]}`}
                aria-hidden="true"
              />
              {y}
            </span>
          ))}
        </div>
      </div>

      {/* Grouped horizontal bar chart */}
      <div className="space-y-5">
        {grouped.map((g) => (
          <div key={g.provider} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-900">{g.label}</span>
              {g.y2024 && g.y2026 && (
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {g.y2024.modelName} → {g.y2026.modelName}
                </span>
              )}
            </div>
            <div className="space-y-1">
              {(
                [
                  { year: 2024 as const, row: g.y2024 },
                  { year: 2025 as const, row: g.y2025 },
                  { year: 2026 as const, row: g.y2026 },
                ] as const
              ).map(({ year, row }) => {
                if (!row) return null;
                const pct = Math.max(
                  1.5,
                  Math.min(100, (row.blendedPer1M / maxBlended) * 100),
                );
                return (
                  <div key={year} className="flex items-center gap-3 text-xs">
                    <span className="w-10 shrink-0 font-mono text-slate-500 tabular-nums">
                      {year}
                    </span>
                    <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${YEAR_STYLE[year]} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                        title={`${row.modelName}: $${row.inputPer1M} in / $${row.outputPer1M} out`}
                      />
                    </div>
                    <span className="w-20 shrink-0 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      ${row.blendedPer1M.toFixed(2)}/1M
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Detailed source table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="px-4 py-2.5 font-semibold">Year</th>
              <th className="px-4 py-2.5 font-semibold">Provider</th>
              <th className="px-4 py-2.5 font-semibold">Model snapshot</th>
              <th className="px-4 py-2.5 text-right font-semibold">In / Out</th>
              <th className="px-4 py-2.5 font-semibold">Context / note</th>
              <th className="px-4 py-2.5 text-right font-semibold">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rowsForTier.map((row) => (
              <tr key={`${row.provider}-${row.year}-${row.modelName}`}>
                <td className="px-4 py-2 font-mono font-semibold text-slate-900 tabular-nums">
                  {row.year}
                </td>
                <td className="px-4 py-2 text-slate-700">{row.providerLabel}</td>
                <td className="px-4 py-2 font-medium text-slate-900">
                  {row.modelName}
                </td>
                <td className="px-4 py-2 text-right font-mono text-slate-900 tabular-nums">
                  ${row.inputPer1M.toFixed(2)} / ${row.outputPer1M.toFixed(2)}
                </td>
                <td className="px-4 py-2 text-slate-600">{row.note}</td>
                <td className="px-4 py-2 text-right">
                  <a
                    href={row.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                  >
                    Docs
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
