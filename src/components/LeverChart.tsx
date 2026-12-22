import { formatCurrency, formatPercent } from "@/lib/format";
import type { LeverBreakdown } from "@/lib/types";

interface LeverChartProps {
  currentMonthlyCost: number;
  levers: LeverBreakdown;
  cacheHitRate?: number;
}

export function LeverChart({
  currentMonthlyCost,
  levers,
  cacheHitRate = 0.95,
}: LeverChartProps) {
  const hitPct = Math.round(cacheHitRate * 100);
  const leverMeta = [
    {
      key: "downgrade" as const,
      label: "1. Model downgrade",
      detail: "Cheapest model meeting your quality tier (list price)",
      barClass: "bg-emerald-700",
      dotClass: "bg-emerald-700",
    },
    {
      key: "caching" as const,
      label: "2. Prompt caching",
      detail: `Repeated prefix on the post-downgrade model (${hitPct}% hit rate)`,
      barClass: "bg-teal-600",
      dotClass: "bg-teal-600",
    },
    {
      key: "batch" as const,
      label: "3. Batch API (24h)",
      detail: "50% off eligible async traffic, after caching",
      barClass: "bg-cyan-700",
      dotClass: "bg-cyan-700",
    },
    {
      key: "routing" as const,
      label: "4. Smart routing",
      detail: "Task-specific easy traffic routed to cheapest small model",
      barClass: "bg-sky-700",
      dotClass: "bg-sky-700",
    },
    {
      key: "committedCapacity" as const,
      label: "5. Meterline committed (20%)",
      detail: "Assumed flat 20% off remaining spend (on top of self-serve)",
      barClass: "bg-slate-800",
      dotClass: "bg-slate-800",
    },
  ];

  const maxVal = Math.max(
    currentMonthlyCost,
    ...leverMeta.map((m) => levers[m.key]),
    1,
  );

  const totalSavings =
    levers.downgrade +
    levers.caching +
    levers.batch +
    levers.routing +
    levers.committedCapacity;

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2
            id="lever-chart-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Savings by lever (applied in strict order)
          </h2>
          <p className="text-sm text-slate-600">
            Each lever applies only to the remaining spend from the step before
            it—zero double-counting.
          </p>
        </div>
        <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
          Total: {formatCurrency(totalSavings)}/mo
        </div>
      </div>

      {/* Stacked proportion bar */}
      {totalSavings > 0 && (
        <div
          className="mb-6 flex h-4 w-full overflow-hidden rounded-full bg-slate-100"
          role="img"
          aria-label={`Stacked breakdown of ${formatCurrency(totalSavings)} monthly savings across 5 levers`}
        >
          {leverMeta.map((item) => {
            const val = levers[item.key];
            if (val <= 0) return null;
            const pct = (val / Math.max(currentMonthlyCost, totalSavings)) * 100;
            return (
              <div
                key={item.key}
                className={`${item.barClass} h-full transition-all duration-500 ease-out`}
                style={{ width: `${Math.max(pct, 1.5)}%` }}
                title={`${item.label}: ${formatCurrency(val)}/mo`}
              />
            );
          })}
        </div>
      )}

      <div className="space-y-4">
        {leverMeta.map((item) => {
          const val = levers[item.key];
          const shareOfBaseline =
            currentMonthlyCost > 0 ? (val / currentMonthlyCost) * 100 : 0;
          const barWidth = Math.min(100, (val / maxVal) * 100);

          return (
            <div key={item.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-900">
                    {item.label}
                  </span>
                  <span className="hidden truncate text-xs text-slate-500 md:inline">
                    — {item.detail}
                  </span>
                </div>
                <div className="flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(val)}/mo
                  </span>
                  <span className="w-10 text-right text-xs text-slate-500">
                    {formatPercent(shareOfBaseline)}
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`${item.barClass} h-full rounded-full transition-all duration-500 ease-out`}
                  style={{ width: val > 0 ? `${Math.max(barWidth, 1.2)}%` : "0%" }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
