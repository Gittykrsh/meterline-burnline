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
  const report = await getPublicReportById(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }
  return NextResponse.json(report);
}
