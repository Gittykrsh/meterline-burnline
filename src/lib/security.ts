import crypto from "crypto";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

/**
 * Allows only http: / https: URLs. Prevents javascript:, data:, or vbscript:
 * injection inside emailed links or redirect targets.
 */
export function sanitizeHttpUrl(raw: string, fallback: string): string {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Resolves the canonical site base URL without trusting arbitrary spoofed
 * Origin headers in emailed report links.
 */
export function resolveSafeSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim().replace(/\/+$/, "");
  const vercelUrl = process.env.VERCEL_URL?.trim().replace(/\/+$/, "");

  if (configured && !(configured.includes("localhost") && (vercelProdUrl || vercelUrl))) {
    return sanitizeHttpUrl(configured, "http://localhost:3000").replace(/\/+$/, "");
  }

  if (vercelProdUrl) {
    return `https://${vercelProdUrl}`;
  }

  if (vercelUrl) {
    return `https://${vercelUrl}`;
  }

  if (configured) {
    return sanitizeHttpUrl(configured, "http://localhost:3000").replace(/\/+$/, "");
  }

  // In local dev without env vars, allow loopback origins only
  const origin = request.headers.get("origin")?.trim();
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
      ) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed origin header
    }
  }

  return "http://localhost:3000";
}

/**
 * Reads and parses a JSON request body while strictly enforcing a byte cap.
 * Defends against oversized payload DoS and memory exhaustion in validators
 * even when Content-Length is omitted or forged.
 */
export async function readBoundedJson(
  request: Request,
  maxBytes: number,
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string }
> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const num = Number(declaredLength);
    if (Number.isFinite(num) && num > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: `Request body too large (max ${Math.round(maxBytes / 1024)} KB).`,
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Could not read request body.",
    };
  }

  const actualBytes = new TextEncoder().encode(rawText).byteLength;
  if (actualBytes > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `Request body too large (max ${Math.round(maxBytes / 1024)} KB).`,
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Invalid JSON request body.",
    };
  }
}

/**
 * Generates a stateless HMAC-SHA256 token authorizing self-serve deletion of a
 * saved report. Returns null if REPORT_TOKEN_SECRET is unset (no weak fallback).
 */
export function createDeleteToken(reportId: string, email: string): string | null {
  const secret = process.env.REPORT_TOKEN_SECRET?.trim();
  if (!secret || secret.length < 16) return null;
  const normalized = email.trim().toLowerCase();
  return crypto
    .createHmac("sha256", secret)
    .update(`delete:${reportId}:${normalized}`)
    .digest("base64url");
}

/**
 * Verifies a report-deletion HMAC token in constant time (prevents timing attacks).
 */
export function verifyDeleteToken(
  reportId: string,
  email: string,
  providedToken: string,
): boolean {
  const expected = createDeleteToken(reportId, email);
  if (!expected || !providedToken) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(providedToken, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
