"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ExternalLink } from "lucide-react";
import {
  MODELS,
  PROVIDERS,
  PROVIDER_LABELS,
  TASK_LABELS,
  TIER_LABELS,
} from "@/lib/models";
import type { ProviderId, TaskType } from "@/lib/types";

type SortKey = "name" | "input" | "output" | "blended" | "tier";

export function ModelsExplorer() {
  const [provider, setProvider] = useState<ProviderId | "all">("all");
  const [task, setTask] = useState<TaskType>("chat");
  const [sortBy, setSortBy] = useState<SortKey>("blended");
  const [asc, setAsc] = useState(true);

  const filtered = useMemo(() => {
    const list =
      provider === "all" ? MODELS : MODELS.filter((m) => m.provider === provider);

    return [...list].sort((a, b) => {
      const aBlended = a.inputPer1M * 0.75 + a.outputPer1M * 0.25;
      const bBlended = b.inputPer1M * 0.75 + b.outputPer1M * 0.25;
      let cmp = 0;
      switch (sortBy) {
        case "name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "input":
          cmp = a.inputPer1M - b.inputPer1M;
          break;
        case "output":
          cmp = a.outputPer1M - b.outputPer1M;
          break;
        case "tier":
          cmp = b.tierByTask[task] - a.tierByTask[task];
          break;
        case "blended":
        default:
          cmp = aBlended - bBlended;
          break;
      }
      return asc ? cmp : -cmp;
    });
  }, [provider, task, sortBy, asc]);

  function toggleSort(key: SortKey) {
    if (sortBy === key) {
      setAsc(!asc);
    } else {
      setSortBy(key);
      setAsc(true);
    }
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProvider("all")}
            className={`btn-tactile whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              provider === "all"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            All ({MODELS.length})
          </button>
          {PROVIDERS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProvider(p)}
              className={`btn-tactile whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                provider === p
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {PROVIDER_LABELS[p]}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <label
            htmlFor="explorer-task"
            className="whitespace-nowrap text-xs font-medium text-slate-600"
          >
            Tier for task:
          </label>
          <select
            id="explorer-task"
            value={task}
            onChange={(e) => setTask(e.target.value as TaskType)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
          >
            {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Rate card table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-600">
              <th className="px-5 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort("name")}
                  className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                >
                  Model
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("input")}
                  className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                >
                  Input / 1M
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("output")}
                  className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                >
                  Output / 1M
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-4 py-3 text-right font-semibold">
                Cache read
              </th>
              <th className="px-4 py-3 text-center font-semibold">Batch API</th>
              <th className="px-4 py-3 text-center">
                <button
                  type="button"
                  onClick={() => toggleSort("tier")}
                  className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                >
                  Tier ({TASK_LABELS[task].split(" ")[0]})
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-5 py-3 text-right font-semibold">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((m) => {
              const tier = m.tierByTask[task];
              const tierColor =
                tier === 3
                  ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                  : tier === 2
                    ? "bg-sky-50 text-sky-800 ring-sky-200"
                    : "bg-slate-100 text-slate-700 ring-slate-200";

              return (
                <tr
                  key={m.id}
                  className="transition-colors duration-150 hover:bg-emerald-50/40"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{m.name}</div>
                    <div className="text-xs text-slate-500">
                      {m.providerLabel} ·{" "}
                      <span className="font-mono">{m.id}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-900 tabular-nums">
                    ${m.inputPer1M.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-900 tabular-nums">
                    ${m.outputPer1M.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {m.supportsCaching && m.cacheReadPer1M !== null
                      ? `$${m.cacheReadPer1M}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-center text-xs">
                    {m.batchDiscount > 0 ? (
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                        -{Math.round(m.batchDiscount * 100)}%
                      </span>
                    ) : (
                      <span className="text-slate-400">No</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tierColor}`}
                    >
                      T{tier} · {TIER_LABELS[tier]}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <a
                      href={m.pricingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Official
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
