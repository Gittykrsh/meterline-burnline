import { beforeEach, describe, expect, it } from "vitest";
import {
  getMemDailySpend,
  getMemRateLimits,
  getPublicReportById,
  insertReport,
} from "@/lib/db";
import {
  checkRateLimit,
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
} from "@/lib/guard";
import { calculateWorkload } from "@/lib/cost-engine";

describe("abuse protection & PII stripping", () => {
  beforeEach(() => {
    delete process.env.DATABASE_URL;
    getMemRateLimits().clear();
    getMemDailySpend().clear();
  });

  it("1. enforces per-IP hourly rate limit cleanly", async () => {
    const first = await checkRateLimit({
      bucket: "intake",
      ip: "203.0.113.10",
      limit: 2,
    });
    const second = await checkRateLimit({
      bucket: "intake",
      ip: "203.0.113.10",
      limit: 2,
    });
    const third = await checkRateLimit({
      bucket: "intake",
      ip: "203.0.113.10",
      limit: 2,
    });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);

    // Different IP gets its own bucket
    const otherIp = await checkRateLimit({
      bucket: "intake",
      ip: "203.0.113.11",
      limit: 2,
    });
    expect(otherIp.allowed).toBe(true);
  });

  it("2. blocks requests once the hard daily LLM spend cap is hit", async () => {
    const r1 = await reserveDailyLlmBudget(3.0, 5.0);
    const r2 = await reserveDailyLlmBudget(2.5, 5.0); // would exceed $5.00
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(false);
    expect(r2.spentUsd).toBeCloseTo(3.0, 5);
  });

  it("3. refunds unused budget margin on reconcile (including failed calls)", async () => {
    await reserveDailyLlmBudget(2.0, 5.0);
    await reconcileDailyLlmBudget(2.0, 0.05);
    const next = await reserveDailyLlmBudget(4.0, 5.0);
    expect(next.allowed).toBe(true);
    expect(next.spentUsd).toBeCloseTo(4.05, 5);
  });

  it("4. strips email and company name from public report reads", async () => {
    const workload = [
      {
        id: "w1",
        label: "Test bot",
        provider: "openai" as const,
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 10_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        taskType: "chat" as const,
        qualityRequirement: "good_enough" as const,
        repeatedPrefixShare: 0.2,
        batchableShare: 0,
      },
    ];
    await insertReport({
      id: "TestPii1",
      createdAt: new Date().toISOString(),
      workload,
      summary: calculateWorkload(workload),
      email: "private@secret-corp.example",
      company: "Secret Corp LLC",
      role: "CTO",
      spendBand: "10k_to_50k",
      alertOptIn: true,
    });

    const pub = await getPublicReportById("TestPii1");
    expect(pub).not.toBeNull();
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain("private@secret-corp.example");
    expect(serialized).not.toContain("Secret Corp LLC");
    expect(serialized).not.toContain("email");
    expect(serialized).not.toContain("company");
  });
});
