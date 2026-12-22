"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

interface ShareButtonsProps {
  sharePath: string;
  headlineText: string;
}

export function ShareButtons({ sharePath, headlineText }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  function getAbsoluteUrl() {
    if (typeof window === "undefined") return sharePath;
    return `${window.location.origin}${sharePath}`;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(getAbsoluteUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  function openShare(platform: "x" | "linkedin") {
    const url = encodeURIComponent(getAbsoluteUrl());
    const text = encodeURIComponent(headlineText);
    const target =
      platform === "x"
        ? `https://twitter.com/intent/tweet?text=${text}&url=${url}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    window.open(target, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Copied link
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy link
          </>
        )}
      </button>
      <button
        type="button"
        onClick={() => openShare("x")}
        className="btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        Share on X
      </button>
      <button
        type="button"
        onClick={() => openShare("linkedin")}
        className="btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
      >
        LinkedIn
      </button>
    </div>
  );
}
