import { describe, expect, it } from "vitest";
import { SAMPLE_CSV_TEMPLATE, parseUsageCsv } from "@/lib/csv-import";

describe("csv usage import", () => {
  it("1. parses generic Burnline CSV template cleanly", () => {
    const res = parseUsageCsv(SAMPLE_CSV_TEMPLATE);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.detectedFormat).toBe("generic");
      expect(res.lines).toHaveLength(2);
      expect(res.lines[0]?.modelId).toBe("gpt-6.3-astra");
      expect(res.lines[1]?.taskType).toBe("classification");
    }
  });

  it("2. aggregates OpenAI-style usage export CSV rows by model", () => {
    const openaiCsv = [
      "snapshot_id,n_requests,n_context_tokens_total,n_generated_tokens_total",
      "gpt-4o-2024-11-20,1000,2000000,400000",
      "gpt-4o-2024-11-20,500,1000000,200000",
    ].join("\n");

    const res = parseUsageCsv(openaiCsv);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.detectedFormat).toBe("openai");
      expect(res.lines).toHaveLength(1);
      expect(res.lines[0]?.requestsPerMonth).toBe(1500);
      expect(res.lines[0]?.avgInputTokens).toBe(2000);
      expect(res.lines[0]?.avgOutputTokens).toBe(400);
      expect(res.lines[0]?.modelId).toBe("gpt-6.3-astra");
      expect(res.lines[0]?.inferredFields).toContain("modelId");
    }
  });

  it("3. detects Anthropic CSV format and derives cache prefix share", () => {
    const anthropicCsv = [
      "model,requests,input_tokens,output_tokens,cache_read_input_tokens",
      "claude-sonnet-4,10000,20000000,5000000,12000000",
    ].join("\n");

    const res = parseUsageCsv(anthropicCsv);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.detectedFormat).toBe("anthropic");
      expect(res.lines[0]?.provider).toBe("anthropic");
      expect(res.lines[0]?.modelId).toBe("claude-sonnet-5.5");
      expect(res.lines[0]?.repeatedPrefixShare).toBeCloseTo(0.6, 2);
    }
  });

  it("4. rejects empty or malformed CSVs with actionable error messages", () => {
    expect(parseUsageCsv("only,headers").ok).toBe(false);
    const badCols = parseUsageCsv("foo,bar\n1,2");
    expect(badCols.ok).toBe(false);
    if (!badCols.ok) {
      expect(badCols.error).toMatch(/model column/i);
    }
  });
});
