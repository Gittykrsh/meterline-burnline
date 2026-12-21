"use client";

import { useState } from "react";
import { AlertCircle, Sparkles } from "lucide-react";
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
      setError("Describe your workload in at least a short sentence (10+ chars).");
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
      aria-labelledby="intake-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <h2
            id="intake-heading"
            className="text-base font-semibold text-slate-900"
          >
            Describe your workload in plain English
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          Optional AI intake · Math is 100% deterministic
        </span>
      </div>

      <form onSubmit={handleParse} className="space-y-3">
        <label htmlFor="plain-english-input" className="sr-only">
          Describe your LLM workload
        </label>
        <textarea
          id="plain-english-input"
          rows={3}
          maxLength={2000}
          placeholder={EXAMPLE_PROMPTS[0]}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Try:</span>
            {EXAMPLE_PROMPTS.map((sample, idx) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setDescription(sample);
                  setError(null);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
              >
                Example {idx + 1}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {description.length}/2000
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {loading ? "Extracting..." : "Parse into form"}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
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
            className="shrink-0 text-xs font-semibold text-amber-900 underline underline-offset-2"
          >
            Jump to manual form ↓
          </button>
        </div>
      )}
    </section>
  );
}
