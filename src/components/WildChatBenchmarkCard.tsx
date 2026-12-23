import { Activity, ExternalLink } from "lucide-react";
import benchmark from "@/data/wildchat-benchmark.json";
import { calculateLineCost } from "@/lib/cost-engine";
import { formatCurrency, formatPercent } from "@/lib/format";

export function WildChatBenchmarkCard() {
  const { totals, inputTokensPerTurn, outputTokensPerTurn } = benchmark;
  const avgInAllTurns = Math.round(
    totals.totalInputTokensEst / Math.max(totals.apiTurns, 1),
  );
  const avgOutAllTurns = Math.round(
    totals.totalOutputTokensEst / Math.max(totals.apiTurns, 1),
  );

  // Run Burnline's real deterministic cost engine on the exact measured WildChat-1M volume
  const costSim = calculateLineCost({
    id: "wildchat-sim",
    label: "WildChat-1M empirical chat profile",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: totals.apiTurns,
    avgInputTokens: avgInAllTurns,
    avgOutputTokens: avgOutAllTurns,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: totals.empiricalRepeatedPrefixShare,
    batchableShare: 0,
  });

  const maxIn = inputTokensPerTurn.p99;
  const pctRows = [
    { key: "p25", label: "p25", valIn: inputTokensPerTurn.p25, valOut: outputTokensPerTurn.p25 },
    { key: "p50", label: "p50 (median)", valIn: inputTokensPerTurn.p50, valOut: outputTokensPerTurn.p50 },
    { key: "p75", label: "p75", valIn: inputTokensPerTurn.p75, valOut: outputTokensPerTurn.p75 },
    { key: "p90", label: "p90", valIn: inputTokensPerTurn.p90, valOut: outputTokensPerTurn.p90 },
    { key: "p95", label: "p95", valIn: inputTokensPerTurn.p95, valOut: outputTokensPerTurn.p95 },
    { key: "p99", label: "p99", valIn: inputTokensPerTurn.p99, valOut: outputTokensPerTurn.p99 },
  ];

  return (
    <section
      id="wildchat-benchmark"
      aria-labelledby="wildchat-heading"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2
              id="wildchat-heading"
              className="text-xl font-bold tracking-tight text-slate-900"
            >
              Empirical Token Benchmark ({benchmark.rawSizeGB} GB WildChat-1M)
            </h2>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Stream-analyzed locally across all{" "}
            <strong>{benchmark.shardCount} Parquet shards</strong> (
            {benchmark.rawSizeGB} GB, ODC-BY license) — raw shards stay
            gitignored while this verified summary ships in the app.
          </p>
        </div>

        <a
          href={benchmark.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Hugging Face
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Key measured stats */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Real conversations
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {totals.conversations.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-slate-500">
            {totals.apiTurns.toLocaleString("en-US")} reconstructed API turns
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Tokens analyzed
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {(
              (totals.totalInputTokensEst + totals.totalOutputTokensEst) /
              1e9
            ).toFixed(2)}
            B
          </p>
          <p className="text-[11px] text-slate-500">
            mean {avgInAllTurns.toLocaleString("en-US")} in / {avgOutAllTurns} out
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3.5 ring-1 ring-emerald-200">
          <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-800">
            Repeated prefix share
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {formatPercent(totals.empiricalRepeatedPrefixShare * 100)}
          </p>
          <p className="text-[11px] text-emerald-900">
            prior history resent per turn
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Multi-turn share
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatPercent(totals.multiTurnShare * 100)}
          </p>
          <p className="text-[11px] text-slate-500">
            p90: {benchmark.turnsPerConversation.p90} turns / chat
          </p>
        </div>
      </div>

      {/* Data cleaning audit strip */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs text-slate-700">
        <span className="font-semibold text-slate-900">Data cleaning audit:</span>{" "}
        {benchmark.cleaningAudit.rawRows.toLocaleString("en-US")} raw rows →{" "}
        <strong className="text-emerald-800">
          {benchmark.cleaningAudit.cleanConversationsKept.toLocaleString("en-US")}{" "}
          clean ({formatPercent(benchmark.cleaningAudit.retentionRate * 100)} kept)
        </strong>{" "}
        · dropped{" "}
        <span className="font-mono">
          {benchmark.cleaningAudit.droppedDuplicateHash.toLocaleString("en-US")}
        </span>{" "}
        duplicates,{" "}
        <span className="font-mono">
          {benchmark.cleaningAudit.droppedRedactedFlagged.toLocaleString("en-US")}
        </span>{" "}
        redacted,{" "}
        <span className="font-mono">
          {benchmark.cleaningAudit.droppedBlankOrInvalidMessages.toLocaleString("en-US")}
        </span>{" "}
        blank/invalid msgs, and{" "}
        <span className="font-mono">
          {benchmark.cleaningAudit.droppedOutlierTurnsOver128k}
        </span>{" "}
        outlier turns &gt;128K tokens.
      </div>

      {/* Percentile bars */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Input tokens per API turn (exact across all{" "}
          {totals.apiTurns.toLocaleString("en-US")} clean turns, zero sampling
          bias)
        </p>
        {pctRows.map((row) => (
          <div key={row.key} className="flex items-center gap-3 text-xs">
            <span className="w-24 shrink-0 font-medium text-slate-600">
              {row.label}
            </span>
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-700"
                style={{
                  width: `${Math.max(1.2, Math.min(100, (row.valIn / maxIn) * 100))}%`,
                }}
              />
            </div>
            <span className="w-36 shrink-0 whitespace-nowrap text-right font-mono text-slate-900 tabular-nums">
              {Math.round(row.valIn).toLocaleString("en-US")} in /{" "}
              {Math.round(row.valOut)} out
            </span>
          </div>
        ))}
      </div>

      {/* Live engine simulation on exact 3.13 GB workload */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-slate-800">
        <p className="font-semibold text-emerald-950">
          Burnline engine run on the full {totals.apiTurns.toLocaleString("en-US")}
          -turn WildChat-1M workload (if run on GPT-6.3 Astra):
        </p>
        <p className="mt-1 font-mono tabular-nums">
          Baseline <strong>{formatCurrency(costSim.currentMonthlyCost)}</strong>{" "}
          → Optimised{" "}
          <strong className="text-emerald-800">
            {formatCurrency(costSim.meterlineMonthlyCost)}
          </strong>{" "}
          (saves{" "}
          <strong className="text-emerald-800">
            {formatCurrency(costSim.totalMonthlySavings)}
          </strong>{" "}
          / {formatPercent(costSim.savingsPercent)} reduction)
        </p>
      </div>
    </section>
  );
}
