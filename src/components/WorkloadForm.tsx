"use client";

import { AlertTriangle, Copy, Plus, Trash2 } from "lucide-react";
import { computeListMonthlyCost } from "@/lib/cost-engine";
import { formatCurrency } from "@/lib/format";
import {
  PROVIDERS,
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_LABELS,
  getModelById,
  getModelsByProvider,
} from "@/lib/models";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

interface WorkloadFormProps {
  lines: WorkloadLine[];
  assumptionsNote?: string;
  needsReview?: boolean;
  onChange: (next: WorkloadLine[]) => void;
  onCalculate: () => void;
}

function InferredBadge() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900">
      Inferred
    </span>
  );
}

function createEmptyLine(): WorkloadLine {
  return {
    id: `line-${Math.random().toString(36).slice(2, 8)}`,
    label: "New workload",
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 25_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.3,
    batchableShare: 0,
  };
}

export function WorkloadForm({
  lines,
  assumptionsNote,
  needsReview,
  onChange,
  onCalculate,
}: WorkloadFormProps) {
  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    const next = lines.map((line, i) => {
      if (i !== index) return line;
      const cleared = new Set(Object.keys(patch));
      const remainingInferred = (line.inferredFields ?? []).filter(
        (field) => !cleared.has(field),
      );
      return {
        ...line,
        ...patch,
        inferredFields: remainingInferred,
      };
    });
    onChange(next);
  }

  function handleProviderChange(index: number, provider: ProviderId) {
    const providerModels = getModelsByProvider(provider);
    const defaultModel = providerModels[0];
    if (!defaultModel) return;
    updateLine(index, { provider, modelId: defaultModel.id });
  }

  function addLine() {
    if (lines.length >= 10) return;
    onChange([...lines, createEmptyLine()]);
  }

  function duplicateLine(index: number) {
    if (lines.length >= 10) return;
    const source = lines[index];
    if (!source) return;
    const copy: WorkloadLine = {
      ...source,
      id: `line-${Math.random().toString(36).slice(2, 8)}`,
      label: `${source.label} (copy)`.slice(0, 120),
    };
    const next = [...lines];
    next.splice(index + 1, 0, copy);
    onChange(next);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    onChange(lines.filter((_, i) => i !== index));
  }

  return (
    <section
      id="manual-form"
      aria-labelledby="workload-form-heading"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="workload-form-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Your workload lines
          </h2>
          <p className="text-sm text-slate-600">
            Changes save automatically in your browser across page reloads.
          </p>
        </div>
        <button
          type="button"
          onClick={addLine}
          disabled={lines.length >= 10}
          className="btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add workload line
        </button>
      </div>

      {needsReview && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              Review the extracted fields before calculating
            </p>
            <p className="mt-0.5 text-amber-900">
              Fields marked{" "}
              <span className="inline-block rounded bg-amber-200/80 px-1 py-0.5 text-[10px] font-semibold uppercase">
                Inferred
              </span>{" "}
              were guessed or mapped from your description. Edit anything that
              looks off, then click <strong>Calculate cost breakdown</strong>.
              {assumptionsNote ? ` (${assumptionsNote})` : ""}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {lines.map((line, index) => {
          const inferred = new Set(line.inferredFields ?? []);
          const hasInferred = inferred.size > 0;
          const providerModels = getModelsByProvider(line.provider);
          const selectedModel = getModelById(line.modelId) ?? providerModels[0];
          const liveBaseline = selectedModel
            ? computeListMonthlyCost(
                selectedModel,
                line.requestsPerMonth,
                line.avgInputTokens,
                line.avgOutputTokens,
              )
            : 0;

          return (
            <div
              key={line.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
                hasInferred
                  ? "border-amber-300 border-l-4 border-l-amber-500"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-xs font-semibold text-slate-700">
                    {index + 1}
                  </span>
                  <label htmlFor={`label-${line.id}`} className="sr-only">
                    Workload name for line {index + 1}
                  </label>
                  <input
                    id={`label-${line.id}`}
                    type="text"
                    value={line.label}
                    onChange={(e) =>
                      updateLine(index, { label: e.target.value })
                    }
                    placeholder="e.g., Support chatbot"
                    className="w-full max-w-sm rounded-lg border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-slate-900 hover:border-slate-200 focus:border-emerald-700 focus:bg-white"
                  />
                  {inferred.has("label") && <InferredBadge />}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 tabular-nums"
                    title="Live list-price estimate before optimization levers"
                  >
                    {formatCurrency(liveBaseline)}/mo
                  </span>
                  <button
                    type="button"
                    onClick={() => duplicateLine(index)}
                    disabled={lines.length >= 10}
                    aria-label={`Duplicate workload line ${line.label}`}
                    className="btn-tactile inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Duplicate
                  </button>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      aria-label={`Remove workload line ${line.label}`}
                      className="btn-tactile inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Provider */}
                <div>
                  <label
                    htmlFor={`provider-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Current provider
                    {inferred.has("provider") && <InferredBadge />}
                  </label>
                  <select
                    id={`provider-${line.id}`}
                    value={line.provider}
                    onChange={(e) =>
                      handleProviderChange(index, e.target.value as ProviderId)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {PROVIDER_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Model */}
                <div>
                  <label
                    htmlFor={`model-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Current model
                    {inferred.has("modelId") && <InferredBadge />}
                  </label>
                  <select
                    id={`model-${line.id}`}
                    value={line.modelId}
                    onChange={(e) =>
                      updateLine(index, { modelId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M}/${m.outputPer1M})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Task type */}
                <div>
                  <label
                    htmlFor={`task-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Task type
                    {inferred.has("taskType") && <InferredBadge />}
                  </label>
                  <select
                    id={`task-${line.id}`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(index, {
                        taskType: e.target.value as TaskType,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
                      <option key={t} value={t}>
                        {TASK_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quality requirement */}
                <div>
                  <label
                    htmlFor={`quality-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Quality requirement
                    {inferred.has("qualityRequirement") && <InferredBadge />}
                  </label>
                  <select
                    id={`quality-${line.id}`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(index, {
                        qualityRequirement: e.target
                          .value as QualityRequirement,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {(
                      Object.keys(QUALITY_LABELS) as QualityRequirement[]
                    ).map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_LABELS[q]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Requests per month */}
                <div>
                  <label
                    htmlFor={`req-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Requests / month
                    {inferred.has("requestsPerMonth") && <InferredBadge />}
                  </label>
                  <input
                    id={`req-${line.id}`}
                    type="number"
                    min={1}
                    step={100}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(index, {
                        requestsPerMonth: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                  />
                </div>

                {/* Avg input tokens */}
                <div>
                  <label
                    htmlFor={`in-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Avg input tokens / req
                    {inferred.has("avgInputTokens") && <InferredBadge />}
                  </label>
                  <input
                    id={`in-${line.id}`}
                    type="number"
                    min={1}
                    step={50}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(index, {
                        avgInputTokens: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                  />
                </div>

                {/* Avg output tokens */}
                <div>
                  <label
                    htmlFor={`out-${line.id}`}
                    className="mb-1 flex items-center text-xs font-medium text-slate-700"
                  >
                    Avg output tokens / req
                    {inferred.has("avgOutputTokens") && <InferredBadge />}
                  </label>
                  <input
                    id={`out-${line.id}`}
                    type="number"
                    min={1}
                    step={25}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(index, {
                        avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                  />
                </div>

                {/* Sliders container */}
                <div className="space-y-3 sm:col-span-2 lg:col-span-1">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                      <label htmlFor={`prefix-${line.id}`} className="flex items-center">
                        Repeated prefix
                        {inferred.has("repeatedPrefixShare") && (
                          <InferredBadge />
                        )}
                      </label>
                      <span className="font-mono tabular-nums text-slate-900">
                        {Math.round(line.repeatedPrefixShare * 100)}%
                      </span>
                    </div>
                    <input
                      id={`prefix-${line.id}`}
                      type="range"
                      min={0}
                      max={95}
                      step={5}
                      value={Math.round(line.repeatedPrefixShare * 100)}
                      onChange={(e) =>
                        updateLine(index, {
                          repeatedPrefixShare: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-emerald-700"
                    />
                  </div>
                </div>
              </div>

              {/* Inline warning when volume or tokens are zero */}
              {(line.requestsPerMonth <= 0 ||
                line.avgInputTokens <= 0 ||
                line.avgOutputTokens <= 0) && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                >
                  Enter values above 0 for requests/month, input tokens, and
                  output tokens to see accurate savings.
                </p>
              )}

              {/* Batch slider row */}
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <label
                      htmlFor={`batch-${line.id}`}
                      className="flex items-center text-xs font-medium text-slate-800"
                    >
                      Share of requests that can wait up to 24 hours (batch API)
                      {inferred.has("batchableShare") && <InferredBadge />}
                    </label>
                    <p className="text-xs text-slate-500">
                      Eligible providers cut input &amp; output prices by 50%.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:w-64">
                    <input
                      id={`batch-${line.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(line.batchableShare * 100)}
                      onChange={(e) =>
                        updateLine(index, {
                          batchableShare: Number(e.target.value) / 100,
                        })
                      }
                      className="flex-1 accent-emerald-700"
                    />
                    <span className="w-10 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {Math.round(line.batchableShare * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onCalculate}
          className="btn-tactile inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald-700 px-7 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-800 hover:shadow-md sm:w-auto"
        >
          Calculate cost breakdown →
        </button>
      </div>
    </section>
  );
}
