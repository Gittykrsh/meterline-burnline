"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Sparkles, X } from "lucide-react";
import type { WorkloadLine } from "@/lib/types";

interface IntakePanelProps {
  onParsed: (lines: WorkloadLine[], assumptionsNote: string) => void;
  onFocusManual: () => void;
}

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Code review assistant on Claude Opus handling 15k PRs/mo (~3,500 input tokens, 600 output) plus RAG docs search on Gemini Pro at 80k queries/mo.",
];

export function IntakePanel({ onParsed, onFocusManual }: IntakePanelProps) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleParse(e: React.FormEvent) {
    e.preventDefault();
    if (description.trim().length < 10) {
      setError(
        "Describe your workload in at least a short sentence (10+ characters).",
      );
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });

      const data = (await res.json()) as {
        lines?: WorkloadLine[];
        assumptionsNote?: string;
        error?: string;
      };

      if (!res.ok || !data.lines || data.lines.length === 0) {
        setError(
          data.error ??
            "Could not parse that automatically. Please use the manual form below.",
        );
        return;
      }

      onParsed(data.lines, data.assumptionsNote ?? "");
    } catch {
      setError(
        "Unable to reach the AI parser right now. No problem — fill in the manual form below instead.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="intake-section"
      aria-labelledby="intake-heading"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2
            id="intake-heading"
            className="text-base font-semibold text-slate-900"
          >
            Describe your workload in plain English
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Optional AI intake · Math stays deterministic
        </span>
      </div>

      <form onSubmit={handleParse} className="space-y-3.5">
        <label htmlFor="plain-english-input" className="sr-only">
          Describe your LLM workload
        </label>
        <div className="relative">
          <textarea
            id="plain-english-input"
            rows={3}
            maxLength={2000}
            placeholder={EXAMPLE_PROMPTS[0]}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError(null);
            }}
            className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/70 px-4 py-3 pr-10 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition hover:border-slate-400 focus:border-emerald-700 focus:bg-white"
          />
          {description.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDescription("");
                setError(null);
              }}
              aria-label="Clear description"
              className="btn-tactile absolute right-2.5 top-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium">Try:</span>
            {EXAMPLE_PROMPTS.map((sample, idx) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setDescription(sample);
                  setError(null);
                }}
                className="btn-tactile min-h-[32px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
              >
                Example {idx + 1}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-xs tabular-nums ${
                description.length > 1800
                  ? "font-semibold text-amber-700"
                  : "text-slate-500"
              }`}
            >
              {description.length}/2000
            </span>
            <button
              type="submit"
              disabled={loading}
              className="btn-tactile inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 hover:shadow disabled:cursor-not-allowed disabled:opacity-65"
            >
              {loading ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Extracting...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Parse into form
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="animate-fade-up mt-4 flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onFocusManual}
            className="btn-tactile shrink-0 rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-200"
          >
            Jump to manual form ↓
          </button>
        </div>
      )}
    </section>
  );
}
