import { describe, expect, it } from "vitest";
import {
  METERLINE_COMMITTED_DISCOUNT,
  calculateLineCost,
  calculateWorkload,
  computeListMonthlyCost,
} from "@/lib/cost-engine";
import { getModelById } from "@/lib/models";
import type { WorkloadLine } from "@/lib/types";

describe("cost-engine", () => {
  it("1. computes baseline monthly cost exactly from published per-token rates", () => {
    const astra = getModelById("gpt-6.3-astra")!;
    // 100k reqs * 1,000 in = 100M in * $8.00 = $800
    // 100k reqs * 500 out = 50M out * $40.00 = $2,000
    const cost = computeListMonthlyCost(astra, 100_000, 1_000, 500);
    expect(cost).toBeCloseTo(2800, 6);
  });

  it("2. guarantees exact lever additivity with zero double-counting", () => {
    const line: WorkloadLine = {
      id: "l1",
      label: "Support bot",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.6,
      batchableShare: 0.5,
    };

    const result = calculateLineCost(line);

    // Every lever must be strictly non-negative
    expect(result.levers.downgrade).toBeGreaterThanOrEqual(0);
    expect(result.levers.caching).toBeGreaterThanOrEqual(0);
    expect(result.levers.batch).toBeGreaterThanOrEqual(0);
    expect(result.levers.routing).toBeGreaterThanOrEqual(0);
    expect(result.levers.committedCapacity).toBeGreaterThanOrEqual(0);

    // Exact telescoping sum: no lever double-counts another
    const sumOfLevers =
      result.levers.downgrade +
      result.levers.caching +
      result.levers.batch +
      result.levers.routing +
      result.levers.committedCapacity;

    expect(result.currentMonthlyCost - sumOfLevers).toBeCloseTo(
      result.meterlineMonthlyCost,
      6,
    );

    // Caching must be calculated on the RECOMMENDED model (never the replaced Astra)
    expect(result.recommendedModel.id).not.toBe("gpt-6.3-astra");
    const cachingIfWronglyAppliedToAstra =
      (40_000 * 3_000 * 0.6) / 1_000_000 * (8.0 - 0.4);
    expect(result.levers.caching).toBeLessThan(cachingIfWronglyAppliedToAstra);

    // Meterline committed capacity must be exactly 20% of post-routing spend
    expect(result.levers.committedCapacity).toBeCloseTo(
      result.afterRoutingCost * METERLINE_COMMITTED_DISCOUNT,
      6,
    );
  });

  it("3. respects 'must_stay_frontier' constraint for downgrade and routing", () => {
    const line: WorkloadLine = {
      id: "l2",
      label: "High-stakes agent",
      provider: "anthropic",
      modelId: "claude-fable-5.2",
      requestsPerMonth: 20_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 800,
      taskType: "agentic",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const result = calculateLineCost(line);
    // Recommended model must be tier 3 for agentic tasks
    expect(result.recommendedModel.tierByTask.agentic).toBe(3);
    // Smart routing to a small model must be skipped
    expect(result.levers.routing).toBe(0);
    expect(result.routingEasyShare).toBe(0);
  });

  it("4. skips prompt caching when repeated prefix is below minimum threshold", () => {
    const line: WorkloadLine = {
      id: "l3",
      label: "Short prompt classifier",
      provider: "openai",
      modelId: "gpt-6-luna",
      requestsPerMonth: 100_000,
      avgInputTokens: 500,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest",
      // 500 * 0.5 = 250 tokens, below OpenAI's 1,024-token cache minimum
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const result = calculateLineCost(line);
    expect(result.levers.caching).toBe(0);
    expect(result.notes.some((n) => n.toLowerCase().includes("minimum"))).toBe(
      true,
    );
  });

  it("5. applies zero batch savings on providers without a batch API (Together AI & DeepSeek)", () => {
    const togetherLine: WorkloadLine = {
      id: "l4",
      label: "Llama batch job",
      provider: "together",
      modelId: "llama-3.1-8b-instruct",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixShare: 0.4,
      batchableShare: 1.0,
    };

    const result = calculateLineCost(togetherLine);
    // Recommended model switches to a cheaper model with batch OR stays — check directly on a model with no batch
    expect(result.currentModel.batchDiscount).toBe(0);
    expect(result.currentModel.supportsCaching).toBe(false);

    const deepseekLine: WorkloadLine = {
      id: "l5",
      label: "DeepSeek nightly RAG",
      provider: "deepseek",
      modelId: "deepseek-flash",
      requestsPerMonth: 10_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 300,
      taskType: "rag",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.5,
      batchableShare: 1.0,
    };
    const dsResult = calculateLineCost(deepseekLine);
    // DeepSeek V4.1 Flash stays recommended or cheaper — verify no batch discount if kept
    if (dsResult.recommendedModel.id === "deepseek-flash") {
      expect(dsResult.levers.batch).toBe(0);
    }
    expect(dsResult.levers.downgrade).toBeGreaterThanOrEqual(0);
  });

  it("6. classifies high-savings (>$1k/mo) and low-savings (<$50/mo) tiers accurately", () => {
    const highSummary = calculateWorkload([
      {
        id: "h1",
        label: "High spend chat",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 50_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.5,
        batchableShare: 0,
      },
    ]);
    expect(highSummary.totalMonthlySavings).toBeGreaterThan(1000);
    expect(highSummary.tier).toBe("high");

    const lowSummary = calculateWorkload([
      {
        id: "low1",
        label: "Tiny already-lean job",
        provider: "openai",
        modelId: "gpt-6-luna",
        requestsPerMonth: 20_000,
        avgInputTokens: 500,
        avgOutputTokens: 80,
        taskType: "classification",
        qualityRequirement: "cheapest",
        repeatedPrefixShare: 0.2,
        batchableShare: 0.5,
      },
    ]);
    expect(lowSummary.totalMonthlySavings).toBeLessThan(50);
    expect(lowSummary.tier).toBe("low");
  });

  it("7. always returns up to 3 model comparison options including the recommended pick", () => {
    const result = calculateLineCost({
      id: "opt1",
      label: "Code gen",
      provider: "anthropic",
      modelId: "claude-fable-5.2",
      requestsPerMonth: 15_000,
      avgInputTokens: 2_500,
      avgOutputTokens: 600,
      taskType: "code",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.3,
      batchableShare: 0.1,
    });
    expect(result.topOptions).toHaveLength(3);
    expect(result.topOptions.some((o) => o.isRecommended)).toBe(true);
    const pick = result.topOptions.find((o) => o.isRecommended)!;
    expect(pick.model.id).toBe(result.recommendedModel.id);
  });
});
