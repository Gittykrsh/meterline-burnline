"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Clock, Loader2 } from "lucide-react";

const SLOTS = [
  { id: "thu-1100", day: "Thu", date: "Next available", time: "11:00 AM IST" },
  { id: "thu-1600", day: "Thu", date: "Next available", time: "4:00 PM IST" },
  { id: "fri-1130", day: "Fri", date: "Next available", time: "11:30 AM IST" },
  { id: "fri-1700", day: "Fri", date: "Next available", time: "5:00 PM IST" },
  { id: "mon-1400", day: "Mon", date: "Next week", time: "2:00 PM IST" },
  { id: "mon-1830", day: "Mon", date: "Next week", time: "6:30 PM IST" },
];

interface BookDemoClientProps {
  reportId?: string;
}

export function BookDemoClient({ reportId }: BookDemoClientProps) {
  const [selectedSlot, setSelectedSlot] = useState(SLOTS[0]!.id);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [spend, setSpend] = useState("$2,000 – $10,000/mo");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    id: string;
    slot: string;
    emailNote: string;
  } | null>(null);

  const slot = SLOTS.find((s) => s.id === selectedSlot) ?? SLOTS[0]!;
  const slotLabel = `${slot.day} · ${slot.time}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slot: slotLabel,
          name: name.trim(),
          email: email.trim(),
          spendBand: spend,
          notes: notes.trim(),
          reportId: reportId ?? "",
          website,
        }),
      });
      const data = (await res.json()) as {
        id?: string;
        slot?: string;
        emailNote?: string;
        error?: string;
      };
      if (!res.ok || !data.id) {
        setError(data.error ?? "Could not save your booking request. Please try again.");
        return;
      }
      setConfirmation({
        id: data.id,
        slot: data.slot ?? slotLabel,
        emailNote: data.emailNote ?? "Request saved.",
      });
    } catch {
      setError("Network error while submitting your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div className="animate-fade-up rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-white">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold text-emerald-950">
          Review request saved
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-emerald-900">
          Held <strong>{confirmation.slot}</strong> for <strong>{email}</strong>{" "}
          ({spend}) — Ref{" "}
          <span className="font-mono font-semibold">#{confirmation.id}</span>.{" "}
          {confirmation.emailNote}
        </p>
        {reportId && (
          <p className="mt-2 text-xs text-emerald-800">
            Linked report:{" "}
            <Link
              href={`/r/${reportId}`}
              className="font-mono font-semibold underline"
            >
              /r/{reportId}
            </Link>
          </p>
        )}
        <p className="mx-auto mt-3 max-w-md text-xs text-emerald-800/80">
          Note: Meterline is a fictional company created for this assignment, so
          no live sales call or billing charge will occur.
        </p>
        <Link
          href="/"
          className="btn-tactile mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Burnline calculator
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-fade-up space-y-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"
    >
      {reportId && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          Attached Burnline report:{" "}
          <Link
            href={`/r/${reportId}`}
            className="font-mono font-semibold underline hover:text-emerald-950"
          >
            /r/{reportId}
          </Link>
        </div>
      )}

      <div>
        <h2 className="mb-3.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Calendar className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          1. Pick a 15-minute slot
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SLOTS.map((s) => {
            const active = selectedSlot === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSlot(s.id)}
                className={`btn-tactile rounded-xl border px-4 py-3.5 text-left ${
                  active
                    ? "border-emerald-700 bg-emerald-50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 hover:shadow-sm"
                }`}
              >
                <span className="block text-xs font-semibold text-slate-900">
                  {s.day} · {s.time}
                </span>
                <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {s.date}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="book-name"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Name
          </label>
          <input
            id="book-name"
            type="text"
            maxLength={120}
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          />
        </div>
        <div>
          <label
            htmlFor="book-email"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Work email <span className="text-rose-700">*</span>
          </label>
          <input
            id="book-email"
            type="email"
            required
            maxLength={254}
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          />
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="book-spend"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Approximate monthly LLM spend
          </label>
          <select
            id="book-spend"
            value={spend}
            onChange={(e) => setSpend(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          >
            <option value="$1,000 – $2,000/mo">$1,000 – $2,000/mo</option>
            <option value="$2,000 – $10,000/mo">$2,000 – $10,000/mo</option>
            <option value="$10,000 – $50,000/mo">$10,000 – $50,000/mo</option>
            <option value="$50,000+/mo">$50,000+/mo</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="book-notes"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            What models or bottlenecks do you want to review?{" "}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="book-notes"
            rows={3}
            maxLength={1000}
            placeholder="e.g., High prompt caching misses on our support bot, evaluating committed capacity."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          />
        </div>
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="book-website">Leave blank</label>
        <input
          id="book-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Saved securely to Postgres with rate limiting. Meterline is fictional
          for this assignment.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="btn-tactile inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving...
            </>
          ) : (
            `Confirm ${slotLabel}`
          )}
        </button>
      </div>
    </form>
  );
}
