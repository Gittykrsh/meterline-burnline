"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { SAMPLE_CSV_TEMPLATE, parseUsageCsv } from "@/lib/csv-import";
import type { WorkloadLine } from "@/lib/types";

interface CsvImportButtonProps {
  onImported: (lines: WorkloadLine[], note: string) => void;
}

export function CsvImportButton({ onImported }: CsvImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-uploading same file
    if (!file) return;

    setError(null);
    if (file.size > 2 * 1024 * 1024) {
      setError("CSV file must be under 2 MB.");
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseUsageCsv(text);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      onImported(parsed.lines, parsed.note);
    } catch {
      setError("Could not read that CSV file. Please try again.");
    }
  }

  function downloadSample() {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "burnline-sample-usage.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload OpenAI, Anthropic, or Burnline usage CSV"
        />
        <button
          type="button"
          onClick={downloadSample}
          className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          title="Download sample CSV template"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Sample CSV
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          Import CSV
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
