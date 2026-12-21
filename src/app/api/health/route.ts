import { NextResponse } from "next/server";
import { hasDatabaseUrl } from "@/lib/db";
import { PRICING_CHECKED_DATE } from "@/lib/models";

/**
 * Public readiness check — returns ONLY boolean configuration flags.
 * Never exposes secret values, hostnames, or API keys.
 */
export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      service: "burnline",
      pricingCheckedDate: PRICING_CHECKED_DATE,
      features: {
        aiIntakeEnabled:
          process.env.AI_INTAKE_ENABLED !== "false" &&
          Boolean(process.env.GEMINI_API_KEY),
        postgresConfigured: hasDatabaseUrl(),
        emailConfigured: Boolean(process.env.RESEND_API_KEY),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
