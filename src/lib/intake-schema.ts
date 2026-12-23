import { z } from "zod";
import { MODEL_BY_ID } from "./models";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
]);

export const TaskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest",
]);

export const WorkloadLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    label: z.string().trim().min(1).max(120),
    provider: ProviderIdSchema,
    modelId: z.string().min(1).max(80),
    requestsPerMonth: z.number().finite().min(1).max(10_000_000_000),
    avgInputTokens: z.number().finite().min(1).max(2_000_000),
    avgOutputTokens: z.number().finite().min(1).max(500_000),
    taskType: TaskTypeSchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixShare: z.number().finite().min(0).max(1),
    batchableShare: z.number().finite().min(0).max(1),
    inferredFields: z.array(z.string()).max(15).optional(),
  })
  .superRefine((val, ctx) => {
    const model = MODEL_BY_ID[val.modelId];
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `Unknown modelId "${val.modelId}".`,
      });
      return;
    }
    if (model.provider !== val.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["provider"],
        message: `Model "${val.modelId}" belongs to provider "${model.provider}", not "${val.provider}".`,
      });
    }
  });

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your workload in at least 10 characters.")
    .max(2000, "Description must be 2,000 characters or fewer."),
});

export const IntakeResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
  assumptionsNote: z.string().max(400).optional(),
});

export const EngineOptionsSchema = z
  .object({
    cacheHitRate: z.number().finite().min(0.5).max(0.99).optional(),
    deepseekOffPeak: z.boolean().optional(),
    routingMultiplier: z.number().finite().min(0).max(1.5).optional(),
  })
  .optional();

export const SaveReportRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(120).optional().or(z.literal("")),
  spendBand: z
    .enum(["under_500", "500_to_2k", "2k_to_10k", "10k_to_50k", "over_50k", ""])
    .optional(),
  alertOptIn: z.boolean().optional().default(false),
  /** Honeypot field — real users leave this empty */
  website: z.string().max(200).optional().or(z.literal("")),
  workload: z.array(WorkloadLineSchema).min(1).max(10),
  engineOptions: EngineOptionsSchema,
});

export const BookingRequestSchema = z.object({
  slot: z.string().trim().min(3).max(80),
  name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().email("Please enter a valid work email.").max(254),
  spendBand: z.string().trim().max(60).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  reportId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{6,32}$/)
    .optional()
    .or(z.literal("")),
  /** Honeypot field — real users leave this empty */
  website: z.string().max(200).optional().or(z.literal("")),
});

export type ValidatedIntakeResponse = z.infer<typeof IntakeResponseSchema>;
export type ValidatedSaveReportRequest = z.infer<typeof SaveReportRequestSchema>;

/**
 * Safely parses raw JSON text emitted by an LLM and validates it against
 * IntakeResponseSchema. Strips accidental Markdown code fences before parsing.
 */
export function parseAndValidateIntakeJson(rawText: string):
  | { ok: true; data: ValidatedIntakeResponse }
  | { ok: false; error: string } {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      error: "The AI parser returned malformed JSON. Please use the manual form below.",
    };
  }

  const result = IntakeResponseSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    return {
      ok: false,
      error: `AI output failed validation (${firstIssue?.path.join(".") || "schema"}: ${firstIssue?.message || "invalid field"}). Please use the manual form below.`,
    };
  }

  return { ok: true, data: result.data };
}
