"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Clock } from "lucide-react";

const SLOTS = [
  { id: "thu-1100", day: "Thu", date: "Next available", time: "11:00 AM IST" },
  { id: "thu-1600", day: "Thu", date: "Next available", time: "4:00 PM IST" },
  { id: "fri-1130", day: "Fri", date: "Next available", time: "11:30 AM IST" },
  { id: "fri-1700", day: "Fri", date: "Next available", time: "5:00 PM IST" },
  { id: "mon-1400", day: "Mon", date: "Next week", time: "2:00 PM IST" },
  { id: "mon-1830", day: "Mon", date: "Next week", time: "6:30 PM IST" },
];

export function BookDemoClient() {
  const [selectedSlot, setSelectedSlot] = useState(SLOTS[0]!.id);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [spend, setSpend] = useState("$2,000 – $10,000/mo");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const slot = SLOTS.find((s) => s.id === selectedSlot) ?? SLOTS[0]!;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="animate-fade-up rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-white">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold text-emerald-950">
          Demo slot requested
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-emerald-900">
          Held <strong>{slot.day} · {slot.time}</strong> for{" "}
          <strong>{email}</strong> ({spend}). No real calendar invite is sent
          because Meterline is a fictional company created for this assignment.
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
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Calendar className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          1. Pick a 15-minute slot
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {SLOTS.map((s) => {
            const active = selectedSlot === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSlot(s.id)}
                className={`btn-tactile rounded-xl border px-3.5 py-3 text-left ${
                  active
                    ? "border-emerald-700 bg-emerald-50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40"
                }`}
              >
                <span className="block text-xs font-semibold text-slate-900">
                  {s.day} · {s.time}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {s.date}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
            placeholder="e.g., High prompt caching misses on our support bot, evaluating committed capacity."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Demo scheduler — Meterline is a fictional company built for this
          assignment (no external booking charge or data sent).
        </p>
        <button
          type="submit"
          className="btn-tactile inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
        >
          Confirm {slot.day} · {slot.time}
        </button>
      </div>
    </form>
  );
}
