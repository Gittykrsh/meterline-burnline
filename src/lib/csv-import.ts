import { getModelById } from "./models";
import type { ProviderId, TaskType, WorkloadLine } from "./types";

export interface CsvImportResult {
  ok: true;
  detectedFormat: "openai" | "anthropic" | "generic";
  lines: WorkloadLine[];
  skippedRows: number;
  note: string;
}

export interface CsvImportError {
  ok: false;
  error: string;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function mapRawModelName(raw: string): {
  provider: ProviderId;
  modelId: string;
  mapped: boolean;
} {
  const normalized = raw.trim().toLowerCase();

  // Exact catalog match first
  if (getModelById(normalized)) {
    const spec = getModelById(normalized)!;
    return { provider: spec.provider, modelId: spec.id, mapped: false };
  }

  if (normalized.includes("gpt-6.3") || normalized.includes("astra")) {
    return { provider: "openai", modelId: "gpt-6.3-astra", mapped: true };
  }
  if (normalized.includes("gpt-6.2") || normalized.includes("sol")) {
    return { provider: "openai", modelId: "gpt-6.2-sol", mapped: true };
  }
  if (normalized.includes("gpt-6.1") || normalized.includes("terra")) {
    return { provider: "openai", modelId: "gpt-6.1-terra", mapped: true };
  }
  if (
    normalized.includes("luna") ||
    normalized.includes("mini") ||
    normalized.includes("nano")
  ) {
    return { provider: "openai", modelId: "gpt-6-luna", mapped: true };
  }
  if (normalized.includes("gpt-4") || normalized.includes("gpt-5") || normalized.includes("o1") || normalized.includes("o3")) {
    return { provider: "openai", modelId: "gpt-6.3-astra", mapped: true };
  }
  if (normalized.includes("fable")) {
    return { provider: "anthropic", modelId: "claude-fable-5.2", mapped: true };
  }
  if (normalized.includes("opus")) {
    return { provider: "anthropic", modelId: "claude-opus-5.5", mapped: true };
  }
  if (normalized.includes("sonnet")) {
    return { provider: "anthropic", modelId: "claude-sonnet-5.5", mapped: true };
  }
  if (normalized.includes("haiku")) {
    return { provider: "anthropic", modelId: "claude-haiku-5.5", mapped: true };
  }
  if (normalized.includes("carbon") || normalized.includes("gemini-2.5-pro") || normalized.includes("gemini-pro")) {
    return { provider: "google", modelId: "gemini-4-carbon", mapped: true };
  }
  if (normalized.includes("neon")) {
    return { provider: "google", modelId: "gemini-4-neon", mapped: true };
  }
  if (normalized.includes("hydrogen") || normalized.includes("flash")) {
    if (normalized.includes("deepseek")) {
      return { provider: "deepseek", modelId: "deepseek-flash", mapped: true };
    }
    return { provider: "google", modelId: "gemini-4-hydrogen", mapped: true };
  }
  if (normalized.includes("mistral-medium")) {
    return { provider: "mistral", modelId: "mistral-medium-3.5", mapped: true };
  }
  if (normalized.includes("mistral-large")) {
    return { provider: "mistral", modelId: "mistral-large-3", mapped: true };
  }
  if (normalized.includes("mistral-small") || normalized.includes("ministral")) {
    return { provider: "mistral", modelId: "mistral-small-4", mapped: true };
  }
  if (normalized.includes("deepseek")) {
    return { provider: "deepseek", modelId: "deepseek-v4-pro", mapped: true };
  }
  if (normalized.includes("405b")) {
    return { provider: "together", modelId: "llama-3.1-405b-instruct", mapped: true };
  }
  if (normalized.includes("70b")) {
    return { provider: "together", modelId: "llama-3.3-70b-instruct", mapped: true };
  }
  if (normalized.includes("8b")) {
    return { provider: "together", modelId: "llama-3.1-8b-instruct", mapped: true };
  }

  return { provider: "openai", modelId: "gpt-6.2-sol", mapped: true };
}

function toNum(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,\s]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Deterministic CSV importer supporting:
 *  - OpenAI usage exports (snapshot_id, n_requests, n_context_tokens_total, n_generated_tokens_total)
 *  - Anthropic usage exports (model, requests/count, input_tokens, output_tokens, cache_read_input_tokens)
 *  - Generic Burnline CSV (label, model, requests_per_month, avg_input_tokens, avg_output_tokens, task_type)
 *
 * Rows sharing the same model are aggregated into one workload line.
 */
export function parseUsageCsv(
  csvText: string,
): CsvImportResult | CsvImportError {
  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);

  if (rawLines.length < 2) {
    return {
      ok: false,
      error: "CSV must contain a header row and at least one data row.",
    };
  }

  const headers = parseCsvLine(rawLines[0]!).map((h) => h.toLowerCase().trim());
  const col = (...candidates: string[]): number => {
    for (const c of candidates) {
      const idx = headers.indexOf(c);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  let detectedFormat: CsvImportResult["detectedFormat"] = "generic";
  if (
    col("n_context_tokens_total") !== -1 ||
    col("n_generated_tokens_total") !== -1 ||
    col("snapshot_id") !== -1
  ) {
    detectedFormat = "openai";
  } else if (
    col("cache_read_input_tokens") !== -1 ||
    (col("input_tokens") !== -1 && col("output_tokens") !== -1)
  ) {
    detectedFormat = "anthropic";
  }

  const modelIdx = col("model", "model_id", "modelid", "snapshot_id");
  const labelIdx = col("label", "name", "workload");
  const reqIdx = col("n_requests", "requests", "requests_per_month", "count");
  const totalInIdx = col("n_context_tokens_total", "input_tokens");
  const totalOutIdx = col("n_generated_tokens_total", "output_tokens");
  const avgInIdx = col("avg_input_tokens", "input_tokens_per_req");
  const avgOutIdx = col("avg_output_tokens", "output_tokens_per_req");
  const cacheReadIdx = col("cache_read_input_tokens", "cached_tokens");
  const taskIdx = col("task_type", "task");

  if (modelIdx === -1) {
    return {
      ok: false,
      error:
        "Could not find a model column (expected 'model', 'model_id', or 'snapshot_id').",
    };
  }
  if (
    totalInIdx === -1 &&
    avgInIdx === -1 &&
    totalOutIdx === -1 &&
    avgOutIdx === -1
  ) {
    return {
      ok: false,
      error:
        "Could not find token columns (expected OpenAI 'n_context_tokens_total', Anthropic 'input_tokens', or generic 'avg_input_tokens').",
    };
  }

  interface Agg {
    label: string;
    rawModel: string;
    requests: number;
    totalIn: number;
    totalOut: number;
    totalCacheRead: number;
    taskType: TaskType;
    mappedModel: boolean;
  }

  const buckets = new Map<string, Agg>();
  let skippedRows = 0;

  for (let i = 1; i < rawLines.length; i += 1) {
    const cells = parseCsvLine(rawLines[i]!);
    const rawModel = cells[modelIdx] ?? "";
    if (!rawModel) {
      skippedRows += 1;
      continue;
    }

    const mapped = mapRawModelName(rawModel);
    const requests = reqIdx !== -1 ? toNum(cells[reqIdx]) : 0;
    const avgIn = avgInIdx !== -1 ? toNum(cells[avgInIdx]) : 0;
    const avgOut = avgOutIdx !== -1 ? toNum(cells[avgOutIdx]) : 0;

    const totalIn =
      totalInIdx !== -1
        ? toNum(cells[totalInIdx])
        : avgIn * (requests || 1);
    const totalOut =
      totalOutIdx !== -1
        ? toNum(cells[totalOutIdx])
        : avgOut * (requests || 1);
    const cacheRead = cacheReadIdx !== -1 ? toNum(cells[cacheReadIdx]) : 0;

    if (totalIn <= 0 && totalOut <= 0) {
      skippedRows += 1;
      continue;
    }

    const rawTask = taskIdx !== -1 ? (cells[taskIdx] ?? "").toLowerCase() : "";
    const validTasks: TaskType[] = [
      "chat",
      "classification",
      "summarisation",
      "code",
      "rag",
      "agentic",
    ];
    const taskType: TaskType = validTasks.includes(rawTask as TaskType)
      ? (rawTask as TaskType)
      : "chat";

    const label =
      labelIdx !== -1 && cells[labelIdx]
        ? cells[labelIdx]!
        : `${rawModel} traffic`;

    const key = `${mapped.modelId}::${labelIdx !== -1 ? label : taskType}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.requests += requests;
      existing.totalIn += totalIn;
      existing.totalOut += totalOut;
      existing.totalCacheRead += cacheRead;
    } else {
      buckets.set(key, {
        label,
        rawModel,
        requests,
        totalIn,
        totalOut,
        totalCacheRead: cacheRead,
        taskType,
        mappedModel: mapped.mapped,
      });
    }
  }

  if (buckets.size === 0) {
    return {
      ok: false,
      error: "No valid usage rows with positive token counts were found in this CSV.",
    };
  }

  const lines: WorkloadLine[] = [];
  let idx = 1;
  for (const agg of buckets.values()) {
    if (lines.length >= 10) break;
    const mapped = mapRawModelName(agg.rawModel);
    const effectiveRequests =
      agg.requests > 0
        ? Math.round(agg.requests)
        : Math.max(1, Math.round(agg.totalIn / 1500));

    const avgInputTokens = Math.max(
      1,
      Math.round(agg.totalIn / effectiveRequests),
    );
    const avgOutputTokens = Math.max(
      1,
      Math.round(agg.totalOut / effectiveRequests),
    );
    const cacheShare =
      agg.totalIn > 0
        ? Math.min(0.95, Math.round((agg.totalCacheRead / agg.totalIn) * 20) / 20)
        : 0;

    const inferredFields = ["qualityRequirement", "batchableShare"];
    if (agg.mappedModel) inferredFields.push("provider", "modelId");
    if (agg.requests <= 0) inferredFields.push("requestsPerMonth");
    if (cacheReadIdx === -1) inferredFields.push("repeatedPrefixShare");
    if (taskIdx === -1) inferredFields.push("taskType");

    lines.push({
      id: `csv-${idx}`,
      label: agg.label.slice(0, 120),
      provider: mapped.provider,
      modelId: mapped.modelId,
      requestsPerMonth: effectiveRequests,
      avgInputTokens,
      avgOutputTokens,
      taskType: agg.taskType,
      qualityRequirement: "good_enough",
      repeatedPrefixShare: cacheShare,
      batchableShare: 0,
      inferredFields,
    });
    idx += 1;
  }

  return {
    ok: true,
    detectedFormat,
    lines,
    skippedRows,
    note: `Imported ${lines.length} workload line(s) from ${detectedFormat.toUpperCase()} CSV format${skippedRows > 0 ? ` (${skippedRows} empty/invalid row(s) skipped)` : ""}. Review inferred defaults before calculating.`,
  };
}

export const SAMPLE_CSV_TEMPLATE = [
  "label,model,requests_per_month,avg_input_tokens,avg_output_tokens,task_type",
  "Support bot,gpt-6.3-astra,40000,2800,450,chat",
  "Nightly ticket tagging,claude-opus-5.5,200000,900,80,classification",
].join("\n");
