"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Lock, Mail } from "lucide-react";
import type { EngineOptions, WorkloadLine, WorkloadSummary } from "@/lib/types";

interface LeadCaptureCardProps {
  workload: WorkloadLine[];
  summary: WorkloadSummary;
  engineOptions?: EngineOptions;
}

export function LeadCaptureCard({
  workload,
  summary,
  engineOptions,
}: LeadCaptureCardProps) {
  const isLowSavings = summary.tier === "low";
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [alertOptIn, setAlertOptIn] = useState(isLowSavings);
  const [website, setWebsite] = useState(""); // honeypot for bots

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{
    shareUrl: string;
    emailNote: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          company,
          role,
          spendBand,
          alertOptIn,
          website,
          workload,
          engineOptions,
        }),
      });
      const data = (await res.json()) as {
        shareUrl?: string;
        emailNote?: string;
        error?: string;
      };
      if (!res.ok || !data.shareUrl) {
        setError(data.error ?? "Could not save your report. Please try again.");
        return;
      }
      setSaved({
        shareUrl: data.shareUrl,
        emailNote: data.emailNote ?? "Report saved.",
      });
    } catch {
      setError("Network error while saving your report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!saved) return;
    try {
      await navigator.clipboard.writeText(saved.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: ignore clipboard denial
    }
  }

  if (saved) {
    return (
      <section
        id="save-report-section"
        aria-live="polite"
        className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-emerald-50 p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
            <Check className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h3 className="text-lg font-semibold text-emerald-950">
                Your shareable report is ready
              </h3>
              <p className="text-sm text-emerald-900">{saved.emailNote}</p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                aria-label="Shareable report URL"
                value={saved.shareUrl}
                className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="btn-tactile inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy link
                  </>
                )}
              </button>
              <a
                href={saved.shareUrl}
                className="btn-tactile inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Open
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-emerald-900">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Your email and company name are stripped from the public URL. Only
              models, volumes, and savings are shown.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="save-report-section"
      aria-labelledby="save-report-heading"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3
            id="save-report-heading"
            className="text-lg font-semibold text-slate-900"
          >
            {isLowSavings
              ? "Tell me when prices drop for my stack"
              : "Save & share this report"}
          </h3>
          <p className="text-sm text-slate-600">
            {isLowSavings
              ? "Get a unique public link now, and we’ll flag you when cheaper eligible models or price cuts drop."
              : "We’ll email you a permanent public link (with a rich link preview for Slack & X). Email and company name are stripped from the shared page."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="lead-email"
              className="mb-1 block text-sm font-medium text-slate-800"
            >
              Work email <span className="text-rose-700">*</span>
            </label>
            <input
              id="lead-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="lead-company"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Company <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="lead-company"
              type="text"
              autoComplete="organization"
              placeholder="Acme Inc."
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700"
            />
          </div>

          <div>
            <label
              htmlFor="lead-role"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Role <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="lead-role"
              type="text"
              placeholder="Staff Engineer / CTO / Founder"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="lead-spend-band"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Total monthly LLM spend{" "}
              <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <select
              id="lead-spend-band"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700"
            >
              <option value="">Select a range...</option>
              <option value="under_500">Under $500/mo</option>
              <option value="500_to_2k">$500 – $2,000/mo</option>
              <option value="2k_to_10k">$2,000 – $10,000/mo</option>
              <option value="10k_to_50k">$10,000 – $50,000/mo</option>
              <option value="over_50k">$50,000+/mo</option>
            </select>
          </div>
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="lead-website">Leave blank</label>
          <input
            id="lead-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={alertOptIn}
            onChange={(e) => setAlertOptIn(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
          />
          Notify me when providers drop prices for the models in this report.
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-800"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={submitting}
            className="btn-tactile inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 hover:shadow disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting
              ? "Saving report..."
              : isLowSavings
                ? "Create link & enable price alerts"
                : "Email me & create public link"}
          </button>
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Email &amp; company are never shown publicly.
          </span>
        </div>
      </form>
    </section>
  );
}
