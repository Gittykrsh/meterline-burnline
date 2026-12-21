import { NextResponse } from "next/server";
import {
  IntakeRequestSchema,
  parseAndValidateIntakeJson,
} from "@/lib/intake-schema";
import {
  checkRateLimit,
  estimateGeminiCallCostUsd,
  getClientIp,
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
} from "@/lib/guard";
import {
  GEMINI_INTAKE_RESPONSE_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
} from "@/lib/prompts";

const MAX_OUTPUT_TOKENS = 1400;
const TIMEOUT_MS = 12_000;

function readPositiveNumberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export async function POST(request: Request) {
  // Feature kill-switch: app must remain usable with AI turned off
  if (process.env.AI_INTAKE_ENABLED === "false") {
    return NextResponse.json(
      {
        error:
          "AI intake is currently turned off. Please enter your workload using the manual form below.",
        code: "AI_DISABLED",
      },
      { status: 503 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI intake is not configured on this environment (missing GEMINI_API_KEY). You can still use the manual workload form below.",
        code: "AI_UNCONFIGURED",
      },
      { status: 503 },
    );
  }

  // Per-IP rate limit
  const ip = getClientIp(request);
  const rateLimitPerHour = Math.floor(
    readPositiveNumberEnv("INTAKE_RATE_LIMIT_PER_HOUR", 10),
  );
  const rl = await checkRateLimit({
    bucket: "intake",
    ip,
    limit: rateLimitPerHour,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Too many AI parse requests from your IP. Please wait ${Math.ceil(rl.retryAfterSeconds / 60)} min or use the manual form below.`,
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      },
    );
  }

  // Parse and validate input length
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "BAD_REQUEST" },
      { status: 400 },
    );
  }

  const parsedInput = IntakeRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error: parsedInput.error.issues[0]?.message ?? "Invalid description.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 },
    );
  }

  const { description } = parsedInput.data;

  // Hard daily spend cap check (default <= $5.00/day)
  const dailyCapUsd = Math.min(
    5.0,
    readPositiveNumberEnv("LLM_DAILY_CAP_USD", 5.0),
  );
  const estimatedUsd = estimateGeminiCallCostUsd(
    description.length,
    MAX_OUTPUT_TOKENS,
  );
  const budget = await reserveDailyLlmBudget(estimatedUsd, dailyCapUsd);
  if (!budget.allowed) {
    return NextResponse.json(
      {
        error: `Daily AI intake budget reached ($${dailyCapUsd.toFixed(2)}/day safety cap). Please use the manual form below — cost calculations run locally for free.`,
        code: "DAILY_CAP_HIT",
      },
      { status: 429 },
    );
  }

  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: INTAKE_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Parse the following LLM workload description into structured JSON:\n\n"""${description}"""`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseSchema: GEMINI_INTAKE_RESPONSE_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      await reconcileDailyLlmBudget(estimatedUsd, 0);
      return NextResponse.json(
        {
          error:
            "The AI parser is temporarily unavailable. Please use the manual workload form below.",
          code: "UPSTREAM_ERROR",
        },
        { status: 502 },
      );
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
      };
    };

    // Reconcile conservative reservation with actual reported tokens
    const promptTokens = payload.usageMetadata?.promptTokenCount;
    const outputTokens = payload.usageMetadata?.candidatesTokenCount;
    if (
      typeof promptTokens === "number" &&
      typeof outputTokens === "number"
    ) {
      const actualUsd = (promptTokens * 1.5 + outputTokens * 7.5) / 1_000_000;
      await reconcileDailyLlmBudget(estimatedUsd, actualUsd);
    }

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "The AI parser returned an empty response. Please use the manual form below.",
          code: "EMPTY_RESPONSE",
        },
        { status: 502 },
      );
    }

    const validated = parseAndValidateIntakeJson(rawText);
    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error, code: "INVALID_LLM_OUTPUT" },
        { status: 422 },
      );
    }

    return NextResponse.json({
      lines: validated.data.lines,
      assumptionsNote: validated.data.assumptionsNote ?? "",
      remainingHourlyRequests: rl.remaining,
    });
  } catch (err) {
    await reconcileDailyLlmBudget(estimatedUsd, 0);
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "The AI parser timed out. Please use the manual workload form below."
          : "Could not reach the AI parser. Please use the manual workload form below.",
        code: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
