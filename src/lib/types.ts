export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together";

export type ModelSizeTier = "flagship" | "mid" | "small";

export type QualityTier = 1 | 2 | 3;

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest";

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  name: string;
  sizeTier: ModelSizeTier;
  contextWindow: number;
  /** USD per 1M standard uncached input tokens */
  inputPer1M: number;
  /** USD per 1M output tokens */
  outputPer1M: number;
  /** Whether prompt/context caching is supported on standard API */
  supportsCaching: boolean;
  /** USD per 1M cached input tokens (read / hit) */
  cacheReadPer1M: number | null;
  /** USD per 1M cache-write tokens (5m TTL or implicit standard rate) */
  cacheWritePer1M: number | null;
  /** Minimum prefix tokens required for caching to trigger */
  minCacheTokens: number;
  /** Batch API discount fraction (e.g., 0.5 = 50% off; 0 = no batch API) */
  batchDiscount: number;
  /** Whether batch discount stacks cleanly on cached tokens */
  batchStacksWithCache: boolean;
  /** Quality tier per task type (3 = Frontier, 2 = Strong/Mid, 1 = Efficient) */
  tierByTask: Record<TaskType, QualityTier>;
  /** Official pricing page URL */
  pricingUrl: string;
  /** Short positioning note shown in comparison tables */
  tradeOffNote: string;
  /** Optional billing caveat (e.g., DeepSeek peak pricing) */
  pricingCaveat?: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Fraction 0..1 of input tokens that are a repeated prefix */
  repeatedPrefixShare: number;
  /** Fraction 0..1 of requests that can wait up to 24 hours */
  batchableShare: number;
  /** Field names inferred by the AI intake parser for user review */
  inferredFields?: string[];
}

export interface ModelOptionComparison {
  model: ModelSpec;
  monthlyCostAtList: number;
  deltaVsCurrent: number;
  qualityTier: QualityTier;
  qualityLabel: string;
  meetsRequirement: boolean;
  isRecommended: boolean;
  tradeOff: string;
}

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
}

export interface LineCostResult {
  line: WorkloadLine;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  routingTargetModel: ModelSpec | null;
  routingEasyShare: number;
  routingReason: string;
  currentMonthlyCost: number;
  afterDowngradeCost: number;
  afterCachingCost: number;
  afterBatchCost: number;
  afterRoutingCost: number;
  /** Self-serve optimized cost (excludes Meterline 20% committed discount) */
  optimizedMonthlyCost: number;
  /** Cost after Meterline flat 20% committed-use discount */
  meterlineMonthlyCost: number;
  levers: LeverBreakdown;
  selfServeMonthlySavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPercent: number;
  reason: string;
  topOptions: ModelOptionComparison[];
  notes: string[];
}

export interface EngineOptions {
  /** Prompt cache hit rate (0.5..0.99, default 0.95) */
  cacheHitRate?: number;
  /** Use DeepSeek off-peak pricing (50% lower than peak) */
  deepseekOffPeak?: boolean;
  /** Scale factor applied to task-specific easy routing shares (0..1.5, default 1.0) */
  routingMultiplier?: number;
}

export interface WorkloadSummary {
  lines: LineCostResult[];
  currentMonthlyCost: number;
  afterDowngradeCost: number;
  afterCachingCost: number;
  afterBatchCost: number;
  afterRoutingCost: number;
  optimizedMonthlyCost: number;
  meterlineMonthlyCost: number;
  levers: LeverBreakdown;
  selfServeMonthlySavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPercent: number;
  tier: "high" | "standard" | "low";
  computedAt: string;
  pricingCheckedDate: string;
  appliedOptions?: Required<EngineOptions>;
}

export interface PublicReportRecord {
  id: string;
  createdAt: string;
  workload: WorkloadLine[];
  summary: WorkloadSummary;
}

export interface StoredReportRecord extends PublicReportRecord {
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  alertOptIn: boolean;
}
