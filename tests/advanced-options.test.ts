import { describe, expect, it } from "vitest";
import { calculateLineCost, calculateWorkload } from "@/lib/cost-engine";
import {
  buildCsvExport,
  buildMarkdownSummary,
  csvEscape,
} from "@/lib/export-report";
import { SAMPLE_WORKLOADS } from "@/lib/models";
import type { WorkloadLine } from "@/lib/types";

describe("advanced assumptions & report export", () => {
  it("1. lowers caching savings when cacheHitRate drops from 95% to 60%", () => {
    const line: WorkloadLine = {
      id: "c1",
      label: "Long-prefix chat",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 50_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.7,
      batchableShare: 0,
    };

    const high = calculateLineCost(line, { cacheHitRate: 0.95 });
    const low = calculateLineCost(line, { cacheHitRate: 0.6 });
    expect(low.levers.caching).toBeLessThan(high.levers.caching);
  });

  it("2. applies exact 50% discount on DeepSeek models when deepseekOffPeak is enabled", () => {
    const line: WorkloadLine = {
      id: "ds1",
      label: "DeepSeek V4 Pro",
      provider: "deepseek",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 20_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 400,
      taskType: "rag",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const peak = calculateLineCost(line, { deepseekOffPeak: false });
    const offPeak = calculateLineCost(line, { deepseekOffPeak: true });
    expect(offPeak.currentMonthlyCost).toBeCloseTo(
      peak.currentMonthlyCost * 0.5,
      6,
    );
  });

  it("3. disables smart routing cleanly when routingMultiplier is 0", () => {
    const line: WorkloadLine = {
      id: "rt1",
      label: "Support bot",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 350,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.4,
      batchableShare: 0,
    };

    const res = calculateLineCost(line, { routingMultiplier: 0 });
    expect(res.levers.routing).toBe(0);
    expect(res.routingEasyShare).toBe(0);
    expect(res.routingReason).toMatch(/Disabled/i);
  });

  it("4. neutralizes spreadsheet formula injection in CSV export (CWE-1236)", () => {
    expect(csvEscape("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(csvEscape("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(csvEscape("@malicious")).toBe("'@malicious");

    const summary = calculateWorkload(SAMPLE_WORKLOADS[0]!.lines);
    const csv = buildCsvExport(summary);
    expect(csv.trim().split("\n").length).toBe(3); // header + 2 lines
    expect(csv).toContain("downgrade_savings_usd");
  });

  it("5. builds clean Markdown Slack/PR summary reflecting custom assumptions", () => {
    const summary = calculateWorkload(SAMPLE_WORKLOADS[2]!.lines, {
      cacheHitRate: 0.85,
      deepseekOffPeak: true,
      routingMultiplier: 0.5,
    });
    const md = buildMarkdownSummary(summary);
    expect(md).toContain("## Burnline LLM Cost Audit");
    expect(md).toContain("85% cache hit rate");
    expect(md).toContain("DeepSeek off-peak");
    expect(md).toContain("WildChat-1M");
  });
});
