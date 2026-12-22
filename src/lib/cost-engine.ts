import {
  MODELS,
  PRICING_CHECKED_DATE,
  TIER_LABELS,
  getModelById,
  getRequiredMinTier,
} from "./models";
import type {
  EngineOptions,
  LineCostResult,
  ModelOptionComparison,
  ModelSpec,
  TaskType,
  WorkloadLine,
  WorkloadSummary,
} from "./types";

/**
 * Meterline's assumed flat committed-use discount applied strictly on top of
 * self-serve optimizations. Stated explicitly in UI and docs.
 */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/**
 * Conservative prompt cache hit rate used for 5-minute TTL / implicit caching.
 * 95% of repeated prefix tokens hit cache; 5% incur a cold cache-write.
 */
export const CACHE_HIT_RATE = 0.95;

/**
 * Assumed share of "easy" requests eligible to be routed to the cheapest
 * tier-1 model when qualityRequirement !== "must_stay_frontier".
 * Rationale is surfaced directly on the results page.
 */
export const ROUTING_EASY_SHARES: Record<
  TaskType,
  { share: number; rationale: string }
> = {
  classification: {
    share: 0.6,
    rationale: "Most classification inputs are unambiguous single-label matches.",
  },
  chat: {
    share: 0.45,
    rationale: "FAQ, greeting, and lookup turns rarely need a mid/frontier model.",
  },
  rag: {
    share: 0.4,
    rationale: "Simple grounded lookups can be answered by an efficient model.",
  },
  summarisation: {
    share: 0.35,
    rationale: "Short, structured summaries work cleanly on smaller models.",
  },
  code: {
    share: 0.25,
    rationale: "Boilerplate edits, docstrings, and formatting can route down safely.",
  },
  agentic: {
    share: 0.2,
    rationale: "Only simple tool-argument extraction steps route to small models.",
  },
};

export const DEFAULT_ENGINE_OPTIONS: Required<EngineOptions> = {
  cacheHitRate: CACHE_HIT_RATE,
  deepseekOffPeak: false,
  routingMultiplier: 1.0,
};

function normalizeOptions(options?: EngineOptions): Required<EngineOptions> {
  const rawHit = options?.cacheHitRate ?? CACHE_HIT_RATE;
  const cacheHitRate = Number.isFinite(rawHit)
    ? Math.max(0.5, Math.min(0.99, rawHit))
    : CACHE_HIT_RATE;
  const rawMult = options?.routingMultiplier ?? 1.0;
  const routingMultiplier = Number.isFinite(rawMult)
    ? Math.max(0, Math.min(1.5, rawMult))
    : 1.0;
  return {
    cacheHitRate,
    deepseekOffPeak: Boolean(options?.deepseekOffPeak),
    routingMultiplier,
  };
}

/**
 * Applies optional DeepSeek off-peak multiplier (exact 50% off documented peak
 * rates on DeepSeek's API) without mutating the base catalog object.
 */
export function resolveEffectiveModel(
  model: ModelSpec,
  deepseekOffPeak: boolean,
): ModelSpec {
  if (!deepseekOffPeak || model.provider !== "deepseek") return model;
  return {
    ...model,
    inputPer1M: model.inputPer1M * 0.5,
    outputPer1M: model.outputPer1M * 0.5,
    cacheReadPer1M:
      model.cacheReadPer1M !== null ? model.cacheReadPer1M * 0.5 : null,
    cacheWritePer1M:
      model.cacheWritePer1M !== null ? model.cacheWritePer1M * 0.5 : null,
    pricingCaveat: "Using DeepSeek off-peak rates (50% lower than peak).",
  };
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Standard list-price monthly spend on a specific model (no levers applied). */
export function computeListMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

/**
 * Effective monthly cost on a model AFTER prompt caching and batch discounts
 * are applied in strict non-overlapping order: caching -> batch.
 */
export function computeCachedAndBatchedCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixShare: number,
  batchableShare: number,
  cacheHitRate: number = CACHE_HIT_RATE,
): { listCost: number; cachingSavings: number; afterCaching: number; batchSavings: number; afterBatch: number; cacheEligible: boolean } {
  const listCost = computeListMonthlyCost(
    model,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
  );

  const prefixShare = clamp01(repeatedPrefixShare);
  const batchShare = clamp01(batchableShare);
  const prefixTokensPerReq = avgInputTokens * prefixShare;
  const hitRate = Math.max(0.5, Math.min(0.99, cacheHitRate));

  // Lever 2: Prompt caching (only if supported and prefix clears min threshold)
  const cacheEligible =
    model.supportsCaching &&
    model.cacheReadPer1M !== null &&
    model.cacheWritePer1M !== null &&
    prefixShare > 0 &&
    prefixTokensPerReq >= model.minCacheTokens;

  let cachingSavings = 0;
  if (
    cacheEligible &&
    model.cacheReadPer1M !== null &&
    model.cacheWritePer1M !== null
  ) {
    const cachedM = (requestsPerMonth * prefixTokensPerReq) / 1_000_000;
    const coldShare = 1 - hitRate;
    const uncachedCost = cachedM * model.inputPer1M;
    const cachedCost =
      cachedM * hitRate * model.cacheReadPer1M +
      cachedM * coldShare * model.cacheWritePer1M;
    cachingSavings = Math.max(0, uncachedCost - cachedCost);
  }

  const afterCaching = Math.max(0, listCost - cachingSavings);

  // Lever 3: Batch pricing (applied to already-cached cost so prefix isn't double-counted)
  let batchSavings = 0;
  if (model.batchDiscount > 0 && batchShare > 0) {
    if (model.batchStacksWithCache) {
      batchSavings = afterCaching * batchShare * model.batchDiscount;
    } else {
      // Conservative fallback if a provider does not stack batch with cache
      const batchBase = Math.min(afterCaching, listCost * batchShare);
      batchSavings = batchBase * model.batchDiscount;
    }
  }

  const afterBatch = Math.max(0, afterCaching - batchSavings);

  return {
    listCost,
    cachingSavings,
    afterCaching,
    batchSavings,
    afterBatch,
    cacheEligible,
  };
}

/**
 * Deterministic cost & recommendation calculation for one workload line.
 *
 * STRICT LEVER ORDER (no double-counting):
 *  1. Model Downgrade  -> selects cheapest model meeting quality tier at list price.
 *  2. Prompt Caching   -> evaluated ONLY on the active (post-downgrade) model.
 *  3. Batch Pricing    -> evaluated ONLY on the post-caching cost of active model.
 *  4. Smart Routing    -> compares post-cache/batch cost of active model vs. cheapest
 *                         small model for the task-specific easy traffic share.
 *  5. Committed (20%)  -> Meterline flat 20% off remaining post-routing spend.
 */
export function calculateLineCost(
  line: WorkloadLine,
  options?: EngineOptions,
): LineCostResult {
  const opts = normalizeOptions(options);
  const baseCurrentModel = getModelById(line.modelId);
  if (!baseCurrentModel) {
    throw new Error(`Unknown model ID: ${line.modelId}`);
  }
  const currentModel = resolveEffectiveModel(
    baseCurrentModel,
    opts.deepseekOffPeak,
  );

  const requests = Math.max(0, line.requestsPerMonth);
  const avgIn = Math.max(0, line.avgInputTokens);
  const avgOut = Math.max(0, line.avgOutputTokens);
  const prefixShare = clamp01(line.repeatedPrefixShare);
  const batchShare = clamp01(line.batchableShare);
  const minTier = getRequiredMinTier(line.qualityRequirement);

  const currentMonthlyCost = computeListMonthlyCost(
    currentModel,
    requests,
    avgIn,
    avgOut,
  );

  // Rank all models by list-price cost for this workload shape
  const rankedAll = MODELS.map((rawModel) => {
    const model = resolveEffectiveModel(rawModel, opts.deepseekOffPeak);
    const cost = computeListMonthlyCost(model, requests, avgIn, avgOut);
    const tier = model.tierByTask[line.taskType];
    return { model, cost, tier, meets: tier >= minTier };
  }).sort((a, b) => a.cost - b.cost);

  const cheapestEligible = rankedAll.find((entry) => entry.meets);

  // Lever 1: Model downgrade (only switch if strictly cheaper than current)
  let recommendedModel: ModelSpec = currentModel;
  let afterDowngradeCost = currentMonthlyCost;
  if (cheapestEligible && cheapestEligible.cost < currentMonthlyCost - 1e-6) {
    recommendedModel = cheapestEligible.model;
    afterDowngradeCost = cheapestEligible.cost;
  }
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Levers 2 & 3 on the ACTIVE (post-downgrade) model — never on the replaced model
  const activeBreakdown = computeCachedAndBatchedCost(
    recommendedModel,
    requests,
    avgIn,
    avgOut,
    prefixShare,
    batchShare,
    opts.cacheHitRate,
  );

  const cachingSavings = activeBreakdown.cachingSavings;
  const afterCachingCost = activeBreakdown.afterCaching;
  const batchSavings = activeBreakdown.batchSavings;
  const afterBatchCost = activeBreakdown.afterBatch;

  // Lever 4: Smart routing (only if allowed by quality requirement & cheaper target exists)
  const cheapestSmall = rankedAll[0]?.model ?? null;
  let routingTargetModel: ModelSpec | null = null;
  let routingEasyShare = 0;
  let routingSavings = 0;
  let routingReason =
    "Skipped because quality requirement is locked to frontier models.";

  if (line.qualityRequirement === "must_stay_frontier") {
    routingEasyShare = 0;
    routingReason =
      "Skipped to honour your 'must stay frontier' quality constraint.";
  } else if (opts.routingMultiplier === 0) {
    routingEasyShare = 0;
    routingReason = "Disabled in Advanced assumptions (0× routing share).";
  } else if (cheapestSmall && cheapestSmall.id !== recommendedModel.id) {
    const smallBreakdown = computeCachedAndBatchedCost(
      cheapestSmall,
      requests,
      avgIn,
      avgOut,
      prefixShare,
      batchShare,
      opts.cacheHitRate,
    );
    if (smallBreakdown.afterBatch < afterBatchCost - 1e-6) {
      const rule = ROUTING_EASY_SHARES[line.taskType];
      routingTargetModel = cheapestSmall;
      routingEasyShare = Math.min(0.9, rule.share * opts.routingMultiplier);
      routingSavings =
        (afterBatchCost - smallBreakdown.afterBatch) * routingEasyShare;
      routingReason = `Routes ${Math.round(routingEasyShare * 100)}% of traffic to ${cheapestSmall.name}. ${rule.rationale}`;
    } else {
      routingReason = `${recommendedModel.name} is already as cheap as the smallest alternative after caching and batching.`;
    }
  } else {
    routingReason = `${recommendedModel.name} is already the lowest-cost model for this workload shape.`;
  }

  const afterRoutingCost = Math.max(0, afterBatchCost - routingSavings);

  // Lever 5: Meterline committed-use capacity (flat 20% off remaining spend)
  const committedSavings = afterRoutingCost * METERLINE_COMMITTED_DISCOUNT;
  const meterlineMonthlyCost = Math.max(0, afterRoutingCost - committedSavings);

  const selfServeMonthlySavings =
    downgradeSavings + cachingSavings + batchSavings + routingSavings;
  const totalMonthlySavings = selfServeMonthlySavings + committedSavings;
  const totalAnnualSavings = totalMonthlySavings * 12;
  const savingsPercent =
    currentMonthlyCost > 0
      ? (totalMonthlySavings / currentMonthlyCost) * 100
      : 0;

  // Build transparent notes explaining non-applied levers
  const notes: string[] = [];
  if (prefixShare > 0 && !activeBreakdown.cacheEligible) {
    if (!recommendedModel.supportsCaching) {
      notes.push(
        `Prompt caching is not available on ${recommendedModel.name} serverless pricing.`,
      );
    } else {
      notes.push(
        `Repeated prefix (~${Math.round(avgIn * prefixShare)} tokens) is below ${recommendedModel.name}'s ${recommendedModel.minCacheTokens}-token caching minimum.`,
      );
    }
  }
  if (batchShare > 0 && recommendedModel.batchDiscount === 0) {
    notes.push(`${recommendedModel.name} does not offer a 24h Batch API discount.`);
  }
  if (recommendedModel.pricingCaveat) {
    notes.push(recommendedModel.pricingCaveat);
  }

  // One-sentence human-readable summary reason
  let reason: string;
  if (recommendedModel.id !== currentModel.id) {
    reason = `Switching to ${recommendedModel.name} preserves ${TIER_LABELS[recommendedModel.tierByTask[line.taskType]]} quality for ${line.taskType} while cutting list cost by ${Math.round((downgradeSavings / Math.max(currentMonthlyCost, 0.0001)) * 100)}%.`;
  } else if (cachingSavings > 0 || batchSavings > 0 || routingSavings > 0) {
    reason = `Keep ${currentModel.name} — apply pricing levers (caching, batch, and/or routing) to trim spend without swapping models.`;
  } else {
    reason = `${currentModel.name} is already the lowest-cost eligible model for this line at its current volume and settings.`;
  }

  // Top 3 model options: ensure recommended model is included, then cheapest alternatives
  const optionPool = rankedAll.filter((e) => e.meets);
  const selectedOptions: typeof rankedAll = [];
  const recEntry = optionPool.find((e) => e.model.id === recommendedModel.id);
  if (recEntry) selectedOptions.push(recEntry);
  for (const entry of optionPool) {
    if (selectedOptions.length >= 3) break;
    if (!selectedOptions.some((s) => s.model.id === entry.model.id)) {
      selectedOptions.push(entry);
    }
  }
  // If fewer than 3 meet the requirement, fill with cheapest overall (flagged clearly)
  if (selectedOptions.length < 3) {
    for (const entry of rankedAll) {
      if (selectedOptions.length >= 3) break;
      if (!selectedOptions.some((s) => s.model.id === entry.model.id)) {
        selectedOptions.push(entry);
      }
    }
  }

  const topOptions: ModelOptionComparison[] = selectedOptions.map((entry) => ({
    model: entry.model,
    monthlyCostAtList: roundMoney(entry.cost),
    deltaVsCurrent: roundMoney(entry.cost - currentMonthlyCost),
    qualityTier: entry.tier,
    qualityLabel: TIER_LABELS[entry.tier],
    meetsRequirement: entry.meets,
    isRecommended: entry.model.id === recommendedModel.id,
    tradeOff: entry.model.tradeOffNote,
  }));

  return {
    line: {
      ...line,
      requestsPerMonth: requests,
      avgInputTokens: avgIn,
      avgOutputTokens: avgOut,
      repeatedPrefixShare: prefixShare,
      batchableShare: batchShare,
    },
    currentModel,
    recommendedModel,
    routingTargetModel,
    routingEasyShare,
    routingReason,
    currentMonthlyCost,
    afterDowngradeCost,
    afterCachingCost,
    afterBatchCost,
    afterRoutingCost,
    optimizedMonthlyCost: afterRoutingCost,
    meterlineMonthlyCost,
    levers: {
      downgrade: downgradeSavings,
      caching: cachingSavings,
      batch: batchSavings,
      routing: routingSavings,
      committedCapacity: committedSavings,
    },
    selfServeMonthlySavings,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsPercent,
    reason,
    topOptions,
    notes,
  };
}

export function calculateWorkload(
  lines: WorkloadLine[],
  options?: EngineOptions,
): WorkloadSummary {
  const opts = normalizeOptions(options);
  const results = lines.map((line) => calculateLineCost(line, opts));

  const sum = (fn: (r: LineCostResult) => number) =>
    results.reduce((acc, r) => acc + fn(r), 0);

  const currentMonthlyCost = sum((r) => r.currentMonthlyCost);
  const afterDowngradeCost = sum((r) => r.afterDowngradeCost);
  const afterCachingCost = sum((r) => r.afterCachingCost);
  const afterBatchCost = sum((r) => r.afterBatchCost);
  const afterRoutingCost = sum((r) => r.afterRoutingCost);
  const optimizedMonthlyCost = afterRoutingCost;
  const meterlineMonthlyCost = sum((r) => r.meterlineMonthlyCost);

  const levers = {
    downgrade: sum((r) => r.levers.downgrade),
    caching: sum((r) => r.levers.caching),
    batch: sum((r) => r.levers.batch),
    routing: sum((r) => r.levers.routing),
    committedCapacity: sum((r) => r.levers.committedCapacity),
  };

  const selfServeMonthlySavings =
    levers.downgrade + levers.caching + levers.batch + levers.routing;
  const totalMonthlySavings =
    selfServeMonthlySavings + levers.committedCapacity;
  const totalAnnualSavings = totalMonthlySavings * 12;
  const savingsPercent =
    currentMonthlyCost > 0
      ? (totalMonthlySavings / currentMonthlyCost) * 100
      : 0;

  let tier: WorkloadSummary["tier"] = "standard";
  if (totalMonthlySavings > 1000) {
    tier = "high";
  } else if (totalMonthlySavings < 50) {
    tier = "low";
  }

  return {
    lines: results,
    currentMonthlyCost,
    afterDowngradeCost,
    afterCachingCost,
    afterBatchCost,
    afterRoutingCost,
    optimizedMonthlyCost,
    meterlineMonthlyCost,
    levers,
    selfServeMonthlySavings,
    totalMonthlySavings,
    totalAnnualSavings,
    savingsPercent,
    tier,
    computedAt: new Date().toISOString(),
    pricingCheckedDate: PRICING_CHECKED_DATE,
    appliedOptions: opts,
  };
}
