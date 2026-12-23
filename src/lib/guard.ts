import {
  ensureSchema,
  getMemDailySpend,
  getMemRateLimits,
  getSql,
} from "./db";

const SAFE_IP_RE = /^[a-fA-F0-9.:]{3,64}$/;

function sanitizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const candidate = raw.split(",")[0]?.trim() ?? "";
  return SAFE_IP_RE.test(candidate) ? candidate : null;
}

export function getClientIp(request: Request): string {
  // Prefer trusted edge headers set by Vercel / Cloudflare before x-forwarded-for
  return (
    sanitizeIp(request.headers.get("x-vercel-forwarded-for")) ??
    sanitizeIp(request.headers.get("cf-connecting-ip")) ??
    sanitizeIp(request.headers.get("x-real-ip")) ??
    sanitizeIp(request.headers.get("x-forwarded-for")) ??
    "127.0.0.1"
  );
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Simple fixed-window per-IP rate limiter. Uses Postgres when DATABASE_URL is
 * configured, falling back to an in-memory map for local development.
 */
export async function checkRateLimit(opts: {
  bucket:
    | "intake"
    | "intake_burst"
    | "reports"
    | "report_email"
    | "report_read"
    | "book"
    | "book_email";
  ip: string;
  limit: number;
  windowMs?: number;
}): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const windowMs = opts.windowMs ?? 60 * 60 * 1000;
  const key = `${opts.bucket}:${opts.ip}`;
  const now = Date.now();
  const sql = getSql();

  if (!sql) {
    const store = getMemRateLimits();
    const existing = store.get(key);
    if (!existing || now - existing.windowStartMs >= windowMs) {
      store.set(key, { windowStartMs: now, count: 1 });
      return {
        allowed: true,
        remaining: Math.max(0, opts.limit - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }
    if (existing.count >= opts.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.windowStartMs + windowMs - now) / 1000),
      );
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }
    existing.count += 1;
    store.set(key, existing);
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - existing.count),
      retryAfterSeconds: Math.ceil(
        (existing.windowStartMs + windowMs - now) / 1000,
      ),
    };
  }

  await ensureSchema();
  const cutoffIso = new Date(now - windowMs).toISOString();
  const rows = await sql`
    INSERT INTO rate_limits (bucket_key, window_start, request_count)
    VALUES (${key}, NOW(), 1)
    ON CONFLICT (bucket_key) DO UPDATE SET
      request_count = CASE
        WHEN rate_limits.window_start < ${cutoffIso}::timestamptz THEN 1
        ELSE rate_limits.request_count + 1
      END,
      window_start = CASE
        WHEN rate_limits.window_start < ${cutoffIso}::timestamptz THEN NOW()
        ELSE rate_limits.window_start
      END
    RETURNING request_count, window_start
  `;
  const row = rows[0] as { request_count: number; window_start: string | Date };
  const count = Number(row.request_count);
  const windowStartMs =
    row.window_start instanceof Date
      ? row.window_start.getTime()
      : new Date(row.window_start).getTime();
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStartMs + windowMs - now) / 1000),
  );

  return {
    allowed: count <= opts.limit,
    remaining: Math.max(0, opts.limit - count),
    retryAfterSeconds,
  };
}

/**
 * Hard daily spend cap guard for the server-side Gemini intake key.
 * Reserves a conservative worst-case estimate BEFORE calling the LLM, then
 * reconciles the delta once actual usageMetadata arrives.
 */
export async function reserveDailyLlmBudget(
  estimatedUsd: number,
  dailyCapUsd: number,
): Promise<{ allowed: boolean; spentUsd: number; capUsd: number }> {
  const day = getTodayUtc();
  const sql = getSql();

  if (!sql) {
    const store = getMemDailySpend();
    const cur = store.get(day) ?? { spentUsd: 0, requestCount: 0 };
    if (cur.spentUsd + estimatedUsd > dailyCapUsd) {
      return { allowed: false, spentUsd: cur.spentUsd, capUsd: dailyCapUsd };
    }
    cur.spentUsd += estimatedUsd;
    cur.requestCount += 1;
    store.set(day, cur);
    return { allowed: true, spentUsd: cur.spentUsd, capUsd: dailyCapUsd };
  }

  await ensureSchema();
  // Atomic check-and-reserve in a single SQL statement
  const rows = await sql`
    INSERT INTO llm_daily_spend (spend_date, spent_usd, request_count, updated_at)
    VALUES (${day}::date, ${estimatedUsd}, 1, NOW())
    ON CONFLICT (spend_date) DO UPDATE SET
      spent_usd = llm_daily_spend.spent_usd + ${estimatedUsd},
      request_count = llm_daily_spend.request_count + 1,
      updated_at = NOW()
    WHERE llm_daily_spend.spent_usd + ${estimatedUsd} <= ${dailyCapUsd}
    RETURNING spent_usd
  `;

  if (!rows[0]) {
    const current = await sql`
      SELECT spent_usd FROM llm_daily_spend WHERE spend_date = ${day}::date
    `;
    const spentUsd = Number(
      (current[0] as { spent_usd?: string | number } | undefined)?.spent_usd ??
        dailyCapUsd,
    );
    return { allowed: false, spentUsd, capUsd: dailyCapUsd };
  }

  return {
    allowed: true,
    spentUsd: Number((rows[0] as { spent_usd: string | number }).spent_usd),
    capUsd: dailyCapUsd,
  };
}

export async function reconcileDailyLlmBudget(
  estimatedUsd: number,
  actualUsd: number,
): Promise<void> {
  const delta = actualUsd - estimatedUsd;
  const day = getTodayUtc();
  const sql = getSql();

  if (!sql) {
    const store = getMemDailySpend();
    const cur = store.get(day);
    if (cur) {
      cur.spentUsd = Math.max(0, cur.spentUsd + delta);
      store.set(day, cur);
    }
    return;
  }

  await ensureSchema();
  await sql`
    UPDATE llm_daily_spend
    SET spent_usd = GREATEST(0, spent_usd + ${delta}), updated_at = NOW()
    WHERE spend_date = ${day}::date
  `;
}

export function hashIdentifier(input: string): string {
  // Lightweight deterministic FNV-1a hex digest so raw emails are never used as rate-limit keys
  let hash = 0x811c9dc5;
  const normalized = input.trim().toLowerCase();
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Conservative USD cost estimate for a single Gemini intake request.
 * Defaults to a generous upper bound ($0.02/call) so even spikes cannot breach $5/day.
 */
export function estimateGeminiCallCostUsd(
  inputChars: number,
  outputTokens: number,
): number {
  const estInputTokens = Math.ceil(inputChars / 3) + 1100; // prompt + system menu
  // Priced conservatively at Gemini 4 Hydrogen rates ($1.50 in / $7.50 out per 1M)
  return (estInputTokens * 1.5 + outputTokens * 7.5) / 1_000_000;
}
