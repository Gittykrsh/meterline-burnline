"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { DEFAULT_ENGINE_OPTIONS } from "@/lib/cost-engine";
import type { EngineOptions } from "@/lib/types";

interface AdvancedAssumptionsProps {
  options: Required<EngineOptions>;
  onChange: (next: Required<EngineOptions>) => void;
}

const ROUTING_MODES = [
  { value: 0, label: "Off (0×)" },
  { value: 0.5, label: "Conservative (0.5×)" },
  { value: 1.0, label: "Default (1×)" },
  { value: 1.25, label: "Aggressive (1.25×)" },
];

export function AdvancedAssumptions({
  options,
  onChange,
}: AdvancedAssumptionsProps) {
  const isCustom =
    options.cacheHitRate !== DEFAULT_ENGINE_OPTIONS.cacheHitRate ||
    options.deepseekOffPeak !== DEFAULT_ENGINE_OPTIONS.deepseekOffPeak ||
    options.routingMultiplier !== DEFAULT_ENGINE_OPTIONS.routingMultiplier;

  return (
    <details className="card-lift rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg py-0.5 text-sm font-semibold text-slate-900 hover:text-emerald-800">
        <span className="inline-flex items-center gap-2.5">
          <SlidersHorizontal
            className="h-4 w-4 text-emerald-700"
            aria-hidden="true"
          />
          Advanced assumptions (optional)
          {isCustom && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 ring-1 ring-emerald-200">
              Customised
            </span>
          )}
        </span>
        <span className="font-mono text-xs font-normal text-slate-500 tabular-nums">
          {Math.round(options.cacheHitRate * 100)}% cache hit · DeepSeek{" "}
          {options.deepseekOffPeak ? "off-peak" : "peak"} ·{" "}
          {options.routingMultiplier}× routing
        </span>
      </summary>

      <div className="mt-5 space-y-6 border-t border-slate-100 pt-5">
        <div className="grid gap-5 md:grid-cols-3">
          {/* Cache hit rate slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="adv-cache-hit"
                className="font-medium text-slate-800"
              >
                Prompt cache hit rate
              </label>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {Math.round(options.cacheHitRate * 100)}%
              </span>
            </div>
            <input
              id="adv-cache-hit"
              type="range"
              min={50}
              max={99}
              step={1}
              value={Math.round(options.cacheHitRate * 100)}
              onChange={(e) =>
                onChange({
                  ...options,
                  cacheHitRate: Number(e.target.value) / 100,
                })
              }
              className="w-full accent-emerald-700"
            />
            <p className="text-[11px] text-slate-500">
              Default is 95% hit / 5% cold write. Lower if your traffic is
              bursty with long gaps (&gt;5 min TTL).
            </p>
          </div>

          {/* Routing aggressiveness */}
          <div className="space-y-2">
            <label
              htmlFor="adv-routing-mult"
              className="block text-xs font-medium text-slate-800"
            >
              Smart routing split scale
            </label>
            <select
              id="adv-routing-mult"
              value={options.routingMultiplier}
              onChange={(e) =>
                onChange({
                  ...options,
                  routingMultiplier: Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
            >
              {ROUTING_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500">
              Scales each task’s default easy-traffic share (capped at 90%;
              still skipped for frontier-locked lines).
            </p>
          </div>

          {/* DeepSeek off-peak toggle */}
          <div className="space-y-2">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={options.deepseekOffPeak}
                onChange={(e) =>
                  onChange({
                    ...options,
                    deepseekOffPeak: e.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
              />
              <span>
                <span className="block font-medium text-slate-800">
                  Use DeepSeek off-peak rates (−50%)
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  Applies outside 01–04 &amp; 06–10 UTC Mon–Fri. Default keeps
                  peak rates conservatively.
                </span>
              </span>
            </label>
          </div>
        </div>

        {isCustom && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_ENGINE_OPTIONS })}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset assumptions to defaults
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
