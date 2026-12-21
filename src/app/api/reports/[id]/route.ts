import { NextResponse } from "next/server";
import { getPublicReportById } from "@/lib/db";

/**
 * Public read endpoint — returns ONLY non-PII fields (models, volumes, savings).
 * Email and company name are stripped at the database query layer.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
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
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load report right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
