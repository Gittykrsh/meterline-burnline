import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function HomeOpenGraphImage() {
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
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              backgroundColor: "#047857",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: "26px",
              fontWeight: 800,
            }}
          >
            B
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{ fontSize: "28px", fontWeight: 700, color: "#0F172A" }}
            >
              Burnline
            </span>
            <span style={{ fontSize: "17px", color: "#64748B" }}>
              by Meterline · Free LLM API Cost Optimizer
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: "68px",
              fontWeight: 800,
              color: "#0F172A",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            Stop overpaying for every LLM API call.
          </span>
          <span style={{ fontSize: "28px", color: "#475569", lineHeight: 1.35 }}>
            Compare 19 models across 6 providers with deterministic math for
            model downgrades, prompt caching, batching, and routing.
          </span>
        </div>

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
          <span>No login required · Zero double-counting</span>
          <span style={{ color: "#047857", fontWeight: 700 }}>
            Audit your bill free →
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
