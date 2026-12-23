import { neon } from "@neondatabase/serverless";
import type {
  PublicReportRecord,
  StoredReportRecord,
  WorkloadLine,
  WorkloadSummary,
} from "./types";

export interface StoredReviewRequest {
  id: string;
  createdAt: string;
  slot: string;
  name?: string;
  email: string;
  spendBand?: string;
  notes?: string;
  reportId?: string;
}

const globalStore = globalThis as typeof globalThis & {
  __burnlineReports?: Map<string, StoredReportRecord>;
  __burnlineReviews?: Map<string, StoredReviewRequest>;
  __burnlineRateLimits?: Map<string, { windowStartMs: number; count: number }>;
  __burnlineDailySpend?: Map<string, { spentUsd: number; requestCount: number }>;
  __burnlineSchemaReady?: boolean;
};

function getMemReviews() {
  if (!globalStore.__burnlineReviews) {
    globalStore.__burnlineReviews = new Map();
  }
  return globalStore.__burnlineReviews;
}

function getMemReports() {
  if (!globalStore.__burnlineReports) {
    globalStore.__burnlineReports = new Map();
  }
  return globalStore.__burnlineReports;
}

export function getMemRateLimits() {
  if (!globalStore.__burnlineRateLimits) {
    globalStore.__burnlineRateLimits = new Map();
  }
  return globalStore.__burnlineRateLimits;
}

export function getMemDailySpend() {
  if (!globalStore.__burnlineDailySpend) {
    globalStore.__burnlineDailySpend = new Map();
  }
  return globalStore.__burnlineDailySpend;
}

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  if (!sql || globalStore.__burnlineSchemaReady) return;

  await sql`
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      workload_json JSONB NOT NULL,
      summary_json JSONB NOT NULL,
      email TEXT NOT NULL,
      company TEXT,
      role TEXT,
      spend_band TEXT,
      alert_opt_in BOOLEAN NOT NULL DEFAULT FALSE
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS rate_limits (
      bucket_key TEXT PRIMARY KEY,
      window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      request_count INTEGER NOT NULL DEFAULT 0
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS llm_daily_spend (
      spend_date DATE PRIMARY KEY,
      spent_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
      request_count INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS review_requests (
      id TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      slot TEXT NOT NULL,
      name TEXT,
      email TEXT NOT NULL,
      spend_band TEXT,
      notes TEXT,
      report_id TEXT
    )
  `;
  globalStore.__burnlineSchemaReady = true;
}

const MAX_MEM_ENTRIES = 10_000;

function setBounded<K, V>(map: Map<K, V>, key: K, value: V) {
  if (!map.has(key) && map.size >= MAX_MEM_ENTRIES) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

export async function insertReport(record: StoredReportRecord): Promise<{
  storage: "postgres" | "memory";
}> {
  const sql = getSql();
  if (!sql) {
    setBounded(getMemReports(), record.id, record);
    return { storage: "memory" };
  }

  await ensureSchema();
  await sql`
    INSERT INTO reports (
      id, created_at, workload_json, summary_json,
      email, company, role, spend_band, alert_opt_in
    ) VALUES (
      ${record.id},
      ${record.createdAt},
      ${JSON.stringify(record.workload)}::jsonb,
      ${JSON.stringify(record.summary)}::jsonb,
      ${record.email},
      ${record.company ?? null},
      ${record.role ?? null},
      ${record.spendBand ?? null},
      ${record.alertOptIn}
    )
  `;
  return { storage: "postgres" };
}

/**
 * Fetches a PUBLIC report snapshot by ID.
 * Explicitly selects ONLY non-PII columns so email and company name NEVER leave
 * the database layer on public share routes.
 */
export async function getPublicReportById(
  id: string,
): Promise<PublicReportRecord | null> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) return null;

  const sql = getSql();
  if (!sql) {
    const found = getMemReports().get(id);
    if (!found) return null;
    // Strip private fields explicitly
    return {
      id: found.id,
      createdAt: found.createdAt,
      workload: found.workload,
      summary: found.summary,
    };
  }

  await ensureSchema();
  const rows = await sql`
    SELECT id, created_at, workload_json, summary_json
    FROM reports
    WHERE id = ${id}
    LIMIT 1
  `;
  const row = rows[0] as
    | {
        id: string;
        created_at: string | Date;
        workload_json: WorkloadLine[];
        summary_json: WorkloadSummary;
      }
    | undefined;
  if (!row) return null;

  return {
    id: row.id,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    workload: row.workload_json,
    summary: row.summary_json,
  };
}

/**
 * Internal server-only helper used solely for HMAC verification on report DELETE.
 * Never exposed directly from any API route.
 */
export async function getStoredReportEmailById(
  id: string,
): Promise<string | null> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) return null;

  const sql = getSql();
  if (!sql) {
    return getMemReports().get(id)?.email ?? null;
  }

  await ensureSchema();
  const rows = await sql`
    SELECT email FROM reports WHERE id = ${id} LIMIT 1
  `;
  const row = rows[0] as { email?: string } | undefined;
  return row?.email ?? null;
}

export async function deleteReportById(id: string): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) return false;

  const sql = getSql();
  if (!sql) {
    return getMemReports().delete(id);
  }

  await ensureSchema();
  const rows = await sql`
    DELETE FROM reports WHERE id = ${id} RETURNING id
  `;
  return rows.length > 0;
}

export async function insertReviewRequest(
  record: StoredReviewRequest,
): Promise<{ storage: "postgres" | "memory" }> {
  const sql = getSql();
  if (!sql) {
    setBounded(getMemReviews(), record.id, record);
    return { storage: "memory" };
  }

  await ensureSchema();
  await sql`
    INSERT INTO review_requests (
      id, created_at, slot, name, email, spend_band, notes, report_id
    ) VALUES (
      ${record.id},
      ${record.createdAt},
      ${record.slot},
      ${record.name ?? null},
      ${record.email},
      ${record.spendBand ?? null},
      ${record.notes ?? null},
      ${record.reportId ?? null}
    )
  `;
  return { storage: "postgres" };
}
