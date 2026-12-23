import { describe, expect, it } from "vitest";
import { BookingRequestSchema } from "@/lib/intake-schema";

describe("15-min review booking validation", () => {
  it("1. accepts valid booking request with optional linked reportId", () => {
    const res = BookingRequestSchema.safeParse({
      slot: "Thu · 11:00 AM IST",
      name: "Alex Rivera",
      email: "alex@company.com",
      spendBand: "$10,000 – $50,000/mo",
      notes: "Want to verify prompt caching savings on support bot.",
      reportId: "m2Od1VduNhS7s8ea",
      website: "",
    });
    expect(res.success).toBe(true);
  });

  it("2. rejects invalid email or malformed reportId", () => {
    expect(
      BookingRequestSchema.safeParse({
        slot: "Thu · 11:00 AM IST",
        email: "not-an-email",
      }).success,
    ).toBe(false);

    expect(
      BookingRequestSchema.safeParse({
        slot: "Thu · 11:00 AM IST",
        email: "alex@company.com",
        reportId: "../bad;id",
      }).success,
    ).toBe(false);
  });

  it("3. enforces max note length", () => {
    expect(
      BookingRequestSchema.safeParse({
        slot: "Thu · 11:00 AM IST",
        email: "alex@company.com",
        notes: "x".repeat(1001),
      }).success,
    ).toBe(false);
  });
});
