import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { HISTORICAL_PRICING_2024_2026 } from "@/data/historical-pricing";
import { PROVIDERS } from "@/lib/models";

describe("historical pricing dataset (2024-2026)", () => {
  it("1. covers all 6 providers across every year (2024, 2025, 2026)", () => {
    for (const year of [2024, 2025, 2026] as const) {
      for (const provider of PROVIDERS) {
        const matches = HISTORICAL_PRICING_2024_2026.filter(
          (r) => r.year === year && r.provider === provider,
        );
        expect(matches.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("2. enforces positive pricing, valid dates, and https source URLs on every row", () => {
    for (const row of HISTORICAL_PRICING_2024_2026) {
      expect(row.inputPer1M).toBeGreaterThan(0);
      expect(row.outputPer1M).toBeGreaterThan(0);
      expect(row.blendedPer1M).toBeCloseTo(
        Math.round((row.inputPer1M * 0.75 + row.outputPer1M * 0.25) * 1000) /
          1000,
        6,
      );
      expect(row.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(row.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it("3. matches downloadable CSV file row count in public/data/", () => {
    const csvPath = path.join(
      process.cwd(),
      "public/data/llm-pricing-history-2024-2026.csv",
    );
    const lines = readFileSync(csvPath, "utf8")
      .trim()
      .split(/\r?\n/);
    expect(lines.length - 1).toBe(HISTORICAL_PRICING_2024_2026.length);
  });
});
