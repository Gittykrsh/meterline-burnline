import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-5 text-center">
      <div className="animate-fade-up flex flex-col items-center">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
          <Flame className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Report or page not found
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
          This shared Burnline link may be mistyped or expired. You can run a
          fresh deterministic LLM cost audit in under a minute — no login needed.
        </p>
        <Link
          href="/"
          className="btn-tactile mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Burnline calculator
        </Link>
      </div>
    </div>
  );
}
