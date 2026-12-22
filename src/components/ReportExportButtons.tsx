"use client";

import { useState } from "react";
import { Check, ClipboardCopy, Download } from "lucide-react";
import { buildCsvExport, buildMarkdownSummary } from "@/lib/export-report";
import type { WorkloadSummary } from "@/lib/types";

interface ReportExportButtonsProps {
  summary: WorkloadSummary;
}

export function ReportExportButtons({ summary }: ReportExportButtonsProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(buildMarkdownSummary(summary));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  function handleDownloadCsv() {
    const csv = buildCsvExport(summary);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `burnline-audit-${summary.pricingCheckedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopyMarkdown}
        className="btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
      >
        {copied ? (
          <>
            <Check
              className="h-3.5 w-3.5 text-emerald-700"
              aria-hidden="true"
            />
            Copied Markdown
          </>
        ) : (
          <>
            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Slack/PR summary
          </>
        )}
      </button>
      <button
        type="button"
        onClick={handleDownloadCsv}
        className="btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Export CSV
      </button>
    </div>
  );
}
