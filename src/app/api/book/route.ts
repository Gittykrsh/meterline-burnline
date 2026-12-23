import crypto from "crypto";
import { NextResponse } from "next/server";
import { insertReviewRequest } from "@/lib/db";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, hashIdentifier } from "@/lib/guard";
import { BookingRequestSchema } from "@/lib/intake-schema";
import { readBoundedJson, resolveSafeSiteUrl } from "@/lib/security";

const MAX_BODY_BYTES = 8 * 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ipRl = await checkRateLimit({
    bucket: "book",
    ip,
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!ipRl.allowed) {
    return NextResponse.json(
      {
        error: `Too many review requests from your IP. Please try again in ${Math.ceil(ipRl.retryAfterSeconds / 60)} min.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipRl.retryAfterSeconds),
          ...NO_STORE_HEADERS,
        },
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

  const parsed = BookingRequestSchema.safeParse(bounded.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Please check your booking details.",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Honeypot spam defense
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { error: "Submission rejected." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Hashed per-email limit prevents inbox bombing
  const emailRl = await checkRateLimit({
    bucket: "book_email",
    ip: hashIdentifier(parsed.data.email),
    limit: 2,
    windowMs: 60 * 60 * 1000,
  });
  if (!emailRl.allowed) {
    return NextResponse.json(
      {
        error:
          "You already submitted 2 review requests with this email in the last hour.",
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

  const id = crypto.randomBytes(6).toString("base64url");
  const createdAt = new Date().toISOString();
  const reportId = parsed.data.reportId || undefined;

  let storage: "postgres" | "memory";
  try {
    const saved = await insertReviewRequest({
      id,
      createdAt,
      slot: parsed.data.slot,
      name: parsed.data.name || undefined,
      email: parsed.data.email,
      spendBand: parsed.data.spendBand || undefined,
      notes: parsed.data.notes || undefined,
      reportId,
    });
    storage = saved.storage;
  } catch {
    return NextResponse.json(
      { error: "Unable to save your booking request right now. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const reportUrl = reportId
    ? `${resolveSafeSiteUrl(request)}/r/${reportId}`
    : undefined;

  const emailRes = await sendBookingConfirmationEmail({
    to: parsed.data.email,
    bookingId: id,
    slot: parsed.data.slot,
    spendBand: parsed.data.spendBand || undefined,
    reportUrl,
  });

  return NextResponse.json(
    {
      id,
      slot: parsed.data.slot,
      storage,
      emailSent: emailRes.sent,
      emailNote: emailRes.sent
        ? "Confirmation email sent."
        : process.env.RESEND_API_KEY
          ? "Request saved! (Resend's onboarding@resend.dev sandbox only delivers to your own Resend account email.)"
          : "Request saved!",
    },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
