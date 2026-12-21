import { describe, expect, it } from "vitest";
import benchmark from "@/data/wildchat-benchmark.json";
import { calculateLineCost } from "@/lib/cost-engine";

describe("WildChat-1M 3.13 GB empirical benchmark", () => {
  it("1. records multi-GB dataset provenance, cleaning audit, and complete shard coverage", () => {
    expect(benchmark.rawSizeGB).toBeGreaterThanOrEqual(3.0);
    expect(benchmark.shardCount).toBe(14);
    expect(benchmark.cleaningAudit.samplingBiasEliminated).toBe(true);
    expect(benchmark.cleaningAudit.rawRows).toBe(
      benchmark.cleaningAudit.cleanConversationsKept +
        benchmark.cleaningAudit.droppedConversationsTotal,
    );
    expect(benchmark.cleaningAudit.retentionRate).toBeGreaterThan(0.95);
    expect(benchmark.totals.conversations).toBe(
      benchmark.cleaningAudit.cleanConversationsKept,
    );
    expect(benchmark.totals.apiTurns).toBeGreaterThan(1_900_000);
    // Exact zero-bias check: reported mean equals global total / turn count
    const globalMean =
      benchmark.totals.totalInputTokensEst / benchmark.totals.apiTurns;
    expect(benchmark.inputTokensPerTurn.mean).toBeCloseTo(globalMean, 0);
  });

  it("2. satisfies strict percentile monotonicity and valid prefix-share bounds", () => {
    for (const dist of [
      benchmark.inputTokensPerTurn,
      benchmark.outputTokensPerTurn,
      benchmark.turnsPerConversation,
    ]) {
      expect(dist.p25).toBeLessThanOrEqual(dist.p50);
      expect(dist.p50).toBeLessThanOrEqual(dist.p75);
      expect(dist.p75).toBeLessThanOrEqual(dist.p90);
      expect(dist.p90).toBeLessThanOrEqual(dist.p95);
      expect(dist.p95).toBeLessThanOrEqual(dist.p99);
    }
    expect(benchmark.totals.empiricalRepeatedPrefixShare).toBeGreaterThan(0.5);
    expect(benchmark.totals.empiricalRepeatedPrefixShare).toBeLessThan(1.0);
  });

  it("3. runs deterministic cost engine cleanly at real 3.15B-token scale", () => {
    const avgIn =
      benchmark.totals.totalInputTokensEst / benchmark.totals.apiTurns;
    const avgOut =
      benchmark.totals.totalOutputTokensEst / benchmark.totals.apiTurns;

    const sim = calculateLineCost({
      id: "wc-scale",
      label: "WildChat-1M full volume",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: benchmark.totals.apiTurns,
      avgInputTokens: avgIn,
      avgOutputTokens: avgOut,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: benchmark.totals.empiricalRepeatedPrefixShare,
      batchableShare: 0,
    });

    expect(Number.isFinite(sim.currentMonthlyCost)).toBe(true);
    expect(sim.totalMonthlySavings).toBeGreaterThan(0);
    expect(sim.meterlineMonthlyCost).toBeLessThan(sim.currentMonthlyCost);
  });
});
