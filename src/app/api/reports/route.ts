import crypto from "crypto";
import { NextResponse } from "next/server";
import { calculateWorkload } from "@/lib/cost-engine";
import { insertReport } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/guard";
import { SaveReportRequestSchema } from "@/lib/intake-schema";

function generateReportId(): string {
  return crypto.randomBytes(6).toString("base64url"); // 8 URL-safe chars
}

function getSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const origin = request.headers.get("origin")?.replace(/\/+$/, "");
  if (origin) return origin;
  return "http://localhost:3000";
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(body);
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

  // Always recompute cost deterministically on the server — never trust client totals
  const summary = calculateWorkload(parsed.data.workload);
  const id = generateReportId();
  const createdAt = new Date().toISOString();

  const { storage } = await insertReport({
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

  const shareUrl = `${getSiteUrl(request)}/r/${id}`;
  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl: shareUrl,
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
        : "Report saved! Email delivery is not configured in this environment yet.",
    },
    { status: 201 },
  );
}
