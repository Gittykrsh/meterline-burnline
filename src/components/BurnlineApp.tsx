"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, ShieldCheck } from "lucide-react";
import {
  DEFAULT_ENGINE_OPTIONS,
  calculateWorkload,
} from "@/lib/cost-engine";
import { SAMPLE_WORKLOADS } from "@/lib/models";
import type { EngineOptions, WorkloadLine, WorkloadSummary } from "@/lib/types";
import { AdvancedAssumptions } from "./AdvancedAssumptions";
import { CsvImportButton } from "./CsvImportButton";
import { IntakePanel } from "./IntakePanel";
import { LeadCaptureCard } from "./LeadCaptureCard";
import { ReportExportButtons } from "./ReportExportButtons";
import { ResultsView } from "./ResultsView";
import { WorkloadForm } from "./WorkloadForm";

const STORAGE_KEY = "burnline_workload_v1";

export function BurnlineApp() {
  const [lines, setLines] = useState<WorkloadLine[]>(
    SAMPLE_WORKLOADS[0]!.lines,
  );
  const [hydrated, setHydrated] = useState(false);
  const [assumptionsNote, setAssumptionsNote] = useState("");
  const [needsReview, setNeedsReview] = useState(false);
  const [engineOptions, setEngineOptions] = useState<Required<EngineOptions>>({
    ...DEFAULT_ENGINE_OPTIONS,
  });
  const [summary, setSummary] = useState<WorkloadSummary | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Restore persisted form state across reloads
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorkloadLine[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed);
        }
      }
    } catch {
      // Ignore corrupt localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota errors
    }
  }, [lines, hydrated]);

  function handleCalculate() {
    setNeedsReview(false);
    const nextSummary = calculateWorkload(lines, engineOptions);
    setSummary(nextSummary);
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handleParsed(parsedLines: WorkloadLine[], note: string) {
    setLines(parsedLines);
    setAssumptionsNote(note);
    setNeedsReview(true);
    // Clear previous result so user explicitly reviews inferred fields BEFORE calculating
    setSummary(null);
    document
      .getElementById("manual-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function loadPreset(presetId: string) {
    const found = SAMPLE_WORKLOADS.find((s) => s.id === presetId);
    if (!found) return;
    setLines(found.lines.map((l) => ({ ...l, inferredFields: [] })));
    setNeedsReview(false);
    setAssumptionsNote("");
    setSummary(calculateWorkload(found.lines, engineOptions));
  }

  const activeStep = summary ? 3 : needsReview ? 2 : 1;

  return (
    <div className="space-y-8">
      {/* Visual 4-step orientation strip */}
      <ol
        aria-label="Audit progress"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {[
          { num: 1, title: "Describe or import", sub: "Plain English, CSV, or manual" },
          { num: 2, title: "Review & tune", sub: "Verify inferred defaults" },
          { num: 3, title: "See exact savings", sub: "Zero double-counting" },
          { num: 4, title: "Save & share", sub: "Optional, PII stripped" },
        ].map((step) => {
          const isCurrent = step.num === activeStep;
          const isDone = step.num < activeStep;
          return (
            <li
              key={step.num}
              className={`rounded-xl border px-3.5 py-2.5 transition ${
                isCurrent
                  ? "border-emerald-700 bg-emerald-50/70 shadow-sm"
                  : isDone
                    ? "border-emerald-200 bg-white"
                    : "border-slate-200/80 bg-white/70"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                    isCurrent || isDone
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {step.num}
                </span>
                <span className="truncate text-xs font-semibold text-slate-900">
                  {step.title}
                </span>
              </div>
              <p className="mt-0.5 pl-7 text-[11px] text-slate-500">
                {step.sub}
              </p>
            </li>
          );
        })}
      </ol>

      {/* Preset quick-load bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/80 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-600">Try a preset:</span>
          {SAMPLE_WORKLOADS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset.id)}
              className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-800 transition hover:bg-emerald-100 hover:text-emerald-900"
            >
              {preset.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <CsvImportButton onImported={handleParsed} />
          <button
            type="button"
            onClick={() => {
              setLines(SAMPLE_WORKLOADS[0]!.lines);
              setNeedsReview(false);
              setAssumptionsNote("");
              setSummary(null);
              try {
                window.localStorage.removeItem(STORAGE_KEY);
              } catch {
                // Ignore
              }
            }}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Step 1: Optional Plain-English Intake */}
      <IntakePanel
        onParsed={handleParsed}
        onFocusManual={() =>
          document
            .getElementById("manual-form")
            ?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
      />

      {/* Step 2: Structured Workload Form (review/edit before calculating) */}
      <WorkloadForm
        lines={lines}
        assumptionsNote={assumptionsNote}
        needsReview={needsReview}
        onChange={(next) => {
          setLines(next);
          if (summary) {
            // Keep results live if already calculated
            setSummary(calculateWorkload(next, engineOptions));
          }
        }}
        onCalculate={handleCalculate}
      />

      {/* Optional Advanced Assumptions (live recompute) */}
      <AdvancedAssumptions
        options={engineOptions}
        onChange={(nextOpts) => {
          setEngineOptions(nextOpts);
          if (summary) {
            setSummary(calculateWorkload(lines, nextOpts));
          }
        }}
      />

      {/* Step 3: Instant Results (no login required) + Email Capture AFTER results */}
      {summary && (
        <div
          ref={resultsRef}
          className="scroll-mt-6 space-y-8 border-t border-slate-200 pt-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Your LLM Cost Breakdown
              </h2>
              <p className="text-sm text-slate-600">
                Free, instant results. No login required.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ReportExportButtons summary={summary} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Deterministic
              </span>
            </div>
          </div>

          <ResultsView summary={summary} />

          {/* Lead capture strictly AFTER user sees their results */}
          <LeadCaptureCard
            workload={lines}
            summary={summary}
            engineOptions={engineOptions}
          />
        </div>
      )}
    </div>
  );
}
