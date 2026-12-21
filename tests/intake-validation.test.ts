import { describe, expect, it } from "vitest";
import {
  IntakeRequestSchema,
  parseAndValidateIntakeJson,
} from "@/lib/intake-schema";
import { estimateGeminiCallCostUsd } from "@/lib/guard";

describe("intake validation & safety", () => {
  it("1. accepts valid structured LLM JSON including markdown code fences", () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "id": "line-1",
          "label": "Support bot",
          "provider": "openai",
          "modelId": "gpt-6.3-astra",
          "requestsPerMonth": 40000,
          "avgInputTokens": 2800,
          "avgOutputTokens": 450,
          "taskType": "chat",
          "qualityRequirement": "good_enough",
          "repeatedPrefixShare": 0.6,
          "batchableShare": 0,
          "inferredFields": ["modelId", "avgInputTokens", "avgOutputTokens"]
        }
      ],
      "assumptionsNote": "Mapped GPT-4-class to GPT-6.3 Astra."
    }
    \`\`\``;

    const result = parseAndValidateIntakeJson(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(1);
      expect(result.data.lines[0]?.inferredFields).toContain("modelId");
    }
  });

  it("2. rejects malformed JSON cleanly so the app falls back to the manual form", () => {
    const result = parseAndValidateIntakeJson("{ not valid json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/malformed JSON/i);
    }
  });

  it("3. rejects unknown modelId or mismatched provider/model pairs", () => {
    const mismatched = JSON.stringify({
      lines: [
        {
          id: "line-1",
          label: "Bad mapping",
          provider: "anthropic",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 10000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.2,
          batchableShare: 0,
        },
      ],
    });
    const res1 = parseAndValidateIntakeJson(mismatched);
    expect(res1.ok).toBe(false);
    if (!res1.ok) {
      expect(res1.error).toMatch(/belongs to provider/i);
    }

    const unknownModel = JSON.stringify({
      lines: [
        {
          id: "line-1",
          label: "Hallucinated model",
          provider: "openai",
          modelId: "gpt-99-ultra",
          requestsPerMonth: 10000,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.2,
          batchableShare: 0,
        },
      ],
    });
    const res2 = parseAndValidateIntakeJson(unknownModel);
    expect(res2.ok).toBe(false);
    if (!res2.ok) {
      expect(res2.error).toMatch(/Unknown modelId/i);
    }
  });

  it("4. enforces input length limits on plain-English intake requests", () => {
    expect(IntakeRequestSchema.safeParse({ description: "short" }).success).toBe(
      false,
    );
    expect(
      IntakeRequestSchema.safeParse({ description: "x".repeat(2001) }).success,
    ).toBe(false);
    expect(
      IntakeRequestSchema.safeParse({
        description: "We run 40k support chats per month on GPT-4.",
      }).success,
    ).toBe(true);
  });

  it("5. conservatively estimates per-call Gemini intake cost well below $5/day cap", () => {
    const cost = estimateGeminiCallCostUsd(2000, 1400);
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThan(0.05);
  });
});
