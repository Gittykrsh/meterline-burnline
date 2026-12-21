"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Flame } from "lucide-react";
import { calculateLineCost } from "@/lib/cost-engine";
import { formatCurrency, formatPercent } from "@/lib/format";
import { MODELS, getModelById } from "@/lib/models";

interface EmbedCalculatorProps {
  initialModelId: string;
  initialRequests: number;
  initialInputTokens: number;
  initialOutputTokens: number;
}

export function EmbedCalculator({
  initialModelId,
  initialRequests,
  initialInputTokens,
  initialOutputTokens,
}: EmbedCalculatorProps) {
  const validInitial = getModelById(initialModelId) ?? MODELS[0]!;
  const [modelId, setModelId] = useState(validInitial.id);
  const [requests, setRequests] = useState(Math.max(100, initialRequests));
  const [avgIn] = useState(Math.max(50, initialInputTokens));
  const [avgOut] = useState(Math.max(20, initialOutputTokens));

  const result = useMemo(() => {
    const spec = getModelById(modelId) ?? validInitial;
    return calculateLineCost({
      id: "embed",
      label: "Embedded workload",
      provider: spec.provider,
      modelId: spec.id,
      requestsPerMonth: requests,
      avgInputTokens: avgIn,
      avgOutputTokens: avgOut,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.4,
      batchableShare: 0.2,
    });
  }, [modelId, requests, avgIn, avgOut, validInitial]);

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-700 text-white">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <span className="text-sm font-bold text-slate-900">
            Burnline Cost Check
          </span>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
          Live estimate
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="embed-model"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Current model
          </label>
          <select
            id="embed-model"
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.providerLabel})
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="embed-req" className="font-medium text-slate-700">
              Requests / month
            </label>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {requests.toLocaleString("en-US")}
            </span>
          </div>
          <input
            id="embed-req"
            type="range"
            min={5000}
            max={250000}
            step={5000}
            value={Math.min(250000, Math.max(5000, requests))}
            onChange={(e) => setRequests(Number(e.target.value))}
            className="w-full accent-emerald-700"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Current / mo
            </p>
            <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(result.currentMonthlyCost)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-emerald-800">
              Potential savings
            </p>
            <p className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
              {formatCurrency(result.totalMonthlySavings)}
              <span className="ml-1 text-xs font-medium">
                ({formatPercent(result.savingsPercent)})
              </span>
            </p>
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          Assumes {avgIn} in / {avgOut} out tokens, 40% cached prefix, 20%
          batchable. Zero double-counting.
        </p>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
        >
          Run full audit on Burnline
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
