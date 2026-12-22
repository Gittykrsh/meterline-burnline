import { NextResponse } from "next/server";
import {
  deleteReportById,
  getPublicReportById,
  getStoredReportEmailById,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/guard";
import { verifyDeleteToken } from "@/lib/security";

/**
 * Public read endpoint — returns ONLY non-PII fields (models, volumes, savings).
 * Email and company name are stripped at the database query layer.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit({
    bucket: "report_read",
    ip,
    limit: 60,
    windowMs: 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rl.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const { id } = await context.params;
  try {
    const report = await getPublicReportById(id);
    if (!report) {
      return NextResponse.json(
        { error: "Report not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(report, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load report right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

/**
 * Self-serve GDPR deletion endpoint requiring a valid HMAC-SHA256 token signed
 * with REPORT_TOKEN_SECRET (sent only in the user's private report email).
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.json(
      { error: "Missing deletion token." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const email = await getStoredReportEmailById(id);
    if (!email || !verifyDeleteToken(id, email, token)) {
      return NextResponse.json(
        { error: "Invalid deletion token." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    await deleteReportById(id);
    return NextResponse.json(
      { deleted: true, id },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to delete report right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
