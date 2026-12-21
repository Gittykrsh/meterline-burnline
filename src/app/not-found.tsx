import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
        <Flame className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        Report or page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        This shared Burnline link may be mistyped or expired. You can run a
        fresh deterministic LLM cost audit in under a minute — no login needed.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Burnline calculator
      </Link>
    </div>
  );
}
