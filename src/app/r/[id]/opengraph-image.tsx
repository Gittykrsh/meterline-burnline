import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/db";
import { formatCurrency, formatPercent } from "@/lib/format";

export const dynamic = "force-dynamic";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  const annual = report
    ? formatCurrency(report.summary.totalAnnualSavings)
    : "$0";
  const monthly = report
    ? formatCurrency(report.summary.totalMonthlySavings)
    : "$0";
  const current = report
    ? formatCurrency(report.summary.currentMonthlyCost)
    : "$0";
  const pct = report ? formatPercent(report.summary.savingsPercent) : "0%";
  const isLow = report?.summary.tier === "low";
  const lineCount = report?.workload.length ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF9F6",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          borderTop: "12px solid #047857",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#047857",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              B
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{ fontSize: "26px", fontWeight: 700, color: "#0F172A" }}
              >
                Burnline
              </span>
              <span style={{ fontSize: "16px", color: "#64748B" }}>
                by Meterline · LLM Cost Optimizer
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#FFFFFF",
              border: "1px solid #CBD5E1",
              borderRadius: "999px",
              padding: "8px 20px",
              fontSize: "18px",
              color: "#334155",
              fontWeight: 600,
            }}
          >
            {`${lineCount} workload line${lineCount === 1 ? "" : "s"} audited`}
          </div>
        </div>

        {/* Main figure */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <span
            style={{
              fontSize: "24px",
              fontWeight: 600,
              color: isLow ? "#334155" : "#047857",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            {isLow
              ? "Already-efficient LLM stack"
              : "Potential annual LLM savings"}
          </span>
          <span
            style={{
              fontSize: isLow ? "72px" : "104px",
              fontWeight: 800,
              color: "#0F172A",
              lineHeight: 1,
              letterSpacing: "-0.03em",
            }}
          >
            {isLow ? "Under $50/mo left" : `${annual}/yr`}
          </span>
          <span style={{ fontSize: "28px", color: "#475569" }}>
            {isLow
              ? `Current spend: ${current}/mo — no inflated savings invented.`
              : `Down from ${current}/mo · saves ${monthly}/mo (${pct} reduction)`}
          </span>
        </div>

        {/* Bottom strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #E2E8F0",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#64748B",
          }}
        >
          <span>
            Deterministic math · zero double-counting · email &amp; company
            stripped
          </span>
          <span style={{ color: "#047857", fontWeight: 700 }}>
            Audit yours free →
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
