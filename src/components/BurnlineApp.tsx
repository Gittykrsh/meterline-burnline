"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, ShieldCheck } from "lucide-react";
import { calculateWorkload } from "@/lib/cost-engine";
import { SAMPLE_WORKLOADS } from "@/lib/models";
import type { WorkloadLine, WorkloadSummary } from "@/lib/types";
import { CsvImportButton } from "./CsvImportButton";
import { IntakePanel } from "./IntakePanel";
import { LeadCaptureCard } from "./LeadCaptureCard";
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
    const nextSummary = calculateWorkload(lines);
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
    setSummary(calculateWorkload(found.lines));
  }

  return (
    <div className="space-y-8">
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
            setSummary(calculateWorkload(next));
          }
        }}
        onCalculate={handleCalculate}
      />

      {/* Step 3: Instant Results (no login required) + Email Capture AFTER results */}
      {summary && (
        <div
          ref={resultsRef}
          className="scroll-mt-6 space-y-8 border-t border-slate-200 pt-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Your LLM Cost Breakdown
              </h2>
              <p className="text-sm text-slate-600">
                Free, instant results. No login required.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Deterministic calculation
            </span>
          </div>

          <ResultsView summary={summary} />

          {/* Lead capture strictly AFTER user sees their results */}
          <LeadCaptureCard workload={lines} summary={summary} />
        </div>
      )}
    </div>
  );
}
