import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  computeCachedAndBatchedCost,
  computeListMonthlyCost,
} from "@/lib/cost-engine";
import { parseUsageCsv } from "@/lib/csv-import";
import { getModelById } from "@/lib/models";
import type { ModelSpec } from "@/lib/types";

interface LiteLlmEntry {
  mode?: string;
  litellm_provider?: string;
  input_cost_per_token?: number;
  output_cost_per_token?: number;
  cache_read_input_token_cost?: number;
  cache_creation_input_token_cost?: number;
  max_input_tokens?: number;
}

interface OpenRouterModel {
  id: string;
  pricing?: { prompt?: string; completion?: string };
}

const litellmRaw = JSON.parse(
  readFileSync(
    path.join(process.cwd(), "public/data/litellm-model-prices.json"),
    "utf8",
  ),
) as Record<string, LiteLlmEntry>;

const litellmKeys = Object.keys(litellmRaw).filter((k) => k !== "sample_spec");

const openRouterRaw = JSON.parse(
  readFileSync(
    path.join(process.cwd(), "public/data/openrouter-models.json"),
    "utf8",
  ),
) as { data: OpenRouterModel[] };

const openRouterModels = openRouterRaw.data;

describe("official large-scale datasets (LiteLLM 6.17 MB + OpenRouter 973 KB)", () => {
  it("1. confirms large-scale real dataset integrity across providers", () => {
    const litellmProviders = new Set(
      litellmKeys
        .map((k) => litellmRaw[k]?.litellm_provider)
        .filter((p): p is string => Boolean(p)),
    );
    const orProviders = new Set(
      openRouterModels.map((m) => m.id.split("/")[0]).filter(Boolean),
    );

    expect(litellmKeys.length).toBeGreaterThanOrEqual(5_000);
    expect(litellmProviders.size).toBeGreaterThanOrEqual(100);
    expect(openRouterModels.length).toBeGreaterThanOrEqual(300);
    expect(orProviders.size).toBeGreaterThanOrEqual(40);
  });

  it("2. cross-checks all 19 curated Burnline models against official LiteLLM / OpenRouter rates", () => {
    const litellmMap: Array<{ ourId: string; key: string; checkCache: boolean }> = [
      { ourId: "gpt-6.3-astra", key: "gpt-6.3-astra", checkCache: true },
      { ourId: "gpt-6.2-sol", key: "gpt-6.2-sol", checkCache: true },
      { ourId: "gpt-6.1-terra", key: "gpt-6.1-terra", checkCache: true },
      { ourId: "gpt-6-luna", key: "gpt-6-luna", checkCache: true },
      { ourId: "claude-fable-5.2", key: "claude-fable-5-2", checkCache: true },
      { ourId: "claude-opus-5.5", key: "claude-opus-5-5", checkCache: true },
      { ourId: "claude-sonnet-5.5", key: "claude-sonnet-5-5", checkCache: true },
      { ourId: "claude-haiku-5.5", key: "claude-haiku-5-5", checkCache: true },
      { ourId: "gemini-4-carbon", key: "gemini/gemini-4-carbon", checkCache: true },
      { ourId: "gemini-4-neon", key: "gemini/gemini-4-neon", checkCache: true },
      { ourId: "gemini-4-hydrogen", key: "gemini/gemini-4-hydrogen", checkCache: true },
      { ourId: "mistral-medium-3.5", key: "mistral/mistral-medium-3.5", checkCache: true },
      { ourId: "mistral-large-3", key: "mistral/mistral-large-3", checkCache: true },
      { ourId: "deepseek-v4-pro", key: "deepseek/deepseek-v4-pro", checkCache: true },
      { ourId: "deepseek-flash", key: "deepseek/deepseek-flash", checkCache: true },
      {
        ourId: "llama-3.1-405b-instruct",
        key: "together_ai/meta-llama/Llama-3.1-405B-Instruct",
        checkCache: false,
      },
      {
        ourId: "llama-3.3-70b-instruct",
        key: "together_ai/meta-llama/Llama-3.3-70B-Instruct-Turbo",
        checkCache: false,
      },
      {
        ourId: "llama-3.1-8b-instruct",
        key: "together_ai/meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
        checkCache: false,
      },
    ];

    for (const row of litellmMap) {
      const ours = getModelById(row.ourId);
      const ref = litellmRaw[row.key];
      expect(ours, `Missing our model ${row.ourId}`).toBeDefined();
      expect(ref, `Missing LiteLLM ref ${row.key}`).toBeDefined();

      expect(ours!.inputPer1M).toBeCloseTo(
        (ref!.input_cost_per_token ?? 0) * 1_000_000,
        3,
      );
      expect(ours!.outputPer1M).toBeCloseTo(
        (ref!.output_cost_per_token ?? 0) * 1_000_000,
        3,
      );
      if (row.checkCache && ours!.cacheReadPer1M !== null) {
        expect(ours!.cacheReadPer1M).toBeCloseTo(
          (ref!.cache_read_input_token_cost ?? 0) * 1_000_000,
          3,
        );
      }
    }

    // 19th model: Mistral Small 4 cross-checked against OpenRouter mistralai/mistral-small-2603
    const mistralSmall = getModelById("mistral-small-4")!;
    const orMistral = openRouterModels.find(
      (m) => m.id === "mistralai/mistral-small-2603",
    );
    expect(orMistral).toBeDefined();
    expect(mistralSmall.inputPer1M).toBeCloseTo(
      Number(orMistral!.pricing?.prompt ?? 0) * 1_000_000,
      3,
    );
    expect(mistralSmall.outputPer1M).toBeCloseTo(
      Number(orMistral!.pricing?.completion ?? 0) * 1_000_000,
      3,
    );
  });

  it("3. stress-tests cost-engine invariants across all 4,400+ priced LiteLLM chat models", () => {
    const start = performance.now();
    let testedCount = 0;

    for (const key of litellmKeys) {
      const ref = litellmRaw[key];
      if (!ref || ref.mode !== "chat") continue;
      const inRate = (ref.input_cost_per_token ?? 0) * 1_000_000;
      const outRate = (ref.output_cost_per_token ?? 0) * 1_000_000;
      if (!Number.isFinite(inRate) || !Number.isFinite(outRate) || inRate <= 0) {
        continue;
      }

      const hasCache =
        typeof ref.cache_read_input_token_cost === "number" &&
        ref.cache_read_input_token_cost >= 0;

      const synthetic: ModelSpec = {
        id: key,
        provider: "openai",
        providerLabel: ref.litellm_provider ?? "unknown",
        name: key,
        sizeTier: "mid",
        contextWindow: ref.max_input_tokens ?? 128_000,
        inputPer1M: inRate,
        outputPer1M: Math.max(0, outRate),
        supportsCaching: hasCache,
        cacheReadPer1M: hasCache
          ? (ref.cache_read_input_token_cost ?? 0) * 1_000_000
          : null,
        cacheWritePer1M:
          typeof ref.cache_creation_input_token_cost === "number"
            ? ref.cache_creation_input_token_cost * 1_000_000
            : inRate,
        minCacheTokens: 1024,
        batchDiscount: 0.5,
        batchStacksWithCache: true,
        tierByTask: {
          chat: 2,
          classification: 2,
          summarisation: 2,
          code: 2,
          rag: 2,
          agentic: 2,
        },
        pricingUrl: "https://github.com/BerriAI/litellm",
        tradeOffNote: "Benchmark entry",
      };

      const listCost = computeListMonthlyCost(synthetic, 50_000, 2_500, 400);
      const res = computeCachedAndBatchedCost(
        synthetic,
        50_000,
        2_500,
        400,
        0.6,
        0.5,
      );

      expect(Number.isFinite(listCost)).toBe(true);
      expect(Number.isFinite(res.afterCaching)).toBe(true);
      expect(Number.isFinite(res.afterBatch)).toBe(true);
      expect(res.cachingSavings).toBeGreaterThanOrEqual(0);
      expect(res.batchSavings).toBeGreaterThanOrEqual(0);
      expect(res.afterCaching).toBeLessThanOrEqual(listCost + 1e-6);
      expect(res.afterBatch).toBeLessThanOrEqual(res.afterCaching + 1e-6);
      testedCount += 1;
    }

    const elapsedMs = performance.now() - start;
    expect(testedCount).toBeGreaterThanOrEqual(4_000);
    expect(elapsedMs).toBeLessThan(2_000);
  });

  it("4. stress-tests CSV importer on all 485 live OpenRouter model IDs", () => {
    const csvRows = [
      "model,requests,input_tokens,output_tokens",
      ...openRouterModels.map((m) => `${m.id},1000,1500000,300000`),
    ].join("\n");

    const parsed = parseUsageCsv(csvRows);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.lines.length).toBeGreaterThan(0);
      expect(parsed.lines.length).toBeLessThanOrEqual(10); // respects form cap
      for (const line of parsed.lines) {
        expect(line.requestsPerMonth).toBeGreaterThan(0);
        expect(line.avgInputTokens).toBeGreaterThan(0);
        expect(line.avgOutputTokens).toBeGreaterThan(0);
        expect(getModelById(line.modelId)).toBeDefined();
      }
    }
  });

  it("5. confirms 50% batch discount against real OpenRouter :batch entries", () => {
    const pairs = [
      "openai/gpt-6.3-astra",
      "google/gemini-4-neon",
      "mistralai/mistral-small-2603",
    ];
    for (const id of pairs) {
      const std = openRouterModels.find((m) => m.id === id);
      const batch = openRouterModels.find((m) => m.id === `${id}:batch`);
      expect(std, `Missing ${id}`).toBeDefined();
      expect(batch, `Missing ${id}:batch`).toBeDefined();
      expect(Number(batch!.pricing?.prompt)).toBeCloseTo(
        Number(std!.pricing?.prompt) * 0.5,
        8,
      );
      expect(Number(batch!.pricing?.completion)).toBeCloseTo(
        Number(std!.pricing?.completion) * 0.5,
        8,
      );
    }
  });
});
