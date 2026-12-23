import crypto from "crypto";
import { NextResponse } from "next/server";
import { calculateWorkload } from "@/lib/cost-engine";
import { insertReport } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, hashIdentifier } from "@/lib/guard";
import { SaveReportRequestSchema } from "@/lib/intake-schema";
import {
  createDeleteToken,
  readBoundedJson,
  resolveSafeSiteUrl,
} from "@/lib/security";

const MAX_BODY_BYTES = 32 * 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function generateReportId(): string {
  // 12 random bytes -> 16 URL-safe base64url chars (~96 bits of entropy)
  return crypto.randomBytes(12).toString("base64url");
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = Number(process.env.REPORT_RATE_LIMIT_PER_HOUR ?? 10);
  const rl = await checkRateLimit({
    bucket: "reports",
    ip,
    limit: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 10,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Too many saved reports from your IP. Please try again in ${Math.ceil(rl.retryAfterSeconds / 60)} min.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      },
    );
  }

  const bounded = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!bounded.ok) {
    return NextResponse.json(
      { error: bounded.error },
      { status: bounded.status, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(bounded.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Please check your form details.",
      },
      { status: 400 },
    );
  }

  // Honeypot spam check: silently reject automated bots filling hidden field
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { error: "Submission rejected." },
      { status: 400 },
    );
  }

  // Per-email rate limit (hashed key — prevents inbox bombing via Resend)
  const emailRl = await checkRateLimit({
    bucket: "report_email",
    ip: hashIdentifier(parsed.data.email),
    limit: 3,
    windowMs: 60 * 60 * 1000,
  });
  if (!emailRl.allowed) {
    return NextResponse.json(
      {
        error:
          "You've already sent 3 reports to this email in the last hour. Please try again shortly.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(emailRl.retryAfterSeconds),
          ...NO_STORE_HEADERS,
        },
      },
    );
  }

  // Always recompute cost deterministically on the server — never trust client totals
  const summary = calculateWorkload(
    parsed.data.workload,
    parsed.data.engineOptions,
  );
  const id = generateReportId();
  const createdAt = new Date().toISOString();

  let storage: "postgres" | "memory";
  try {
    const saved = await insertReport({
      id,
      createdAt,
      workload: parsed.data.workload,
      summary,
      email: parsed.data.email,
      company: parsed.data.company || undefined,
      role: parsed.data.role || undefined,
      spendBand: parsed.data.spendBand || undefined,
      alertOptIn: parsed.data.alertOptIn,
    });
    storage = saved.storage;
  } catch {
    return NextResponse.json(
      { error: "Unable to save your report right now. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const siteUrl = resolveSafeSiteUrl(request);
  const shareUrl = `${siteUrl}/r/${id}`;
  const deleteToken = createDeleteToken(id, parsed.data.email);
  const deleteUrl = deleteToken
    ? `${siteUrl}/api/reports/${id}?token=${encodeURIComponent(deleteToken)}`
    : undefined;

  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl: shareUrl,
    deleteUrl,
    summary,
    alertOptIn: parsed.data.alertOptIn,
  });

  return NextResponse.json(
    {
      id,
      shareUrl,
      storage,
      emailSent: emailResult.sent,
      emailNote: emailResult.sent
        ? "Report link emailed to you."
        : process.env.RESEND_API_KEY
          ? "Report saved! Email delivery was rejected by the sender (note: Resend's onboarding@resend.dev sandbox only delivers to your own Resend account email)."
          : "Report saved! Email delivery is not configured in this environment yet.",
    },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
