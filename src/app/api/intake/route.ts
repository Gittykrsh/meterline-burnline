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
import { readBoundedJson } from "@/lib/security";

const MAX_OUTPUT_TOKENS = 1400;
const MAX_BODY_BYTES = 8 * 1024;
const TIMEOUT_MS = 12_000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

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

  // 2-tier per-IP rate limit: burst (3/min) + hourly (default 10/hr)
  const ip = getClientIp(request);
  const burst = await checkRateLimit({
    bucket: "intake_burst",
    ip,
    limit: 3,
    windowMs: 60 * 1000,
  });
  if (!burst.allowed) {
    return NextResponse.json(
      {
        error:
          "Slow down a moment — max 3 AI parses per minute. You can also use the manual form below.",
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(burst.retryAfterSeconds),
          ...NO_STORE_HEADERS,
        },
      },
    );
  }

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
        headers: {
          "Retry-After": String(rl.retryAfterSeconds),
          ...NO_STORE_HEADERS,
        },
      },
    );
  }

  // Parse and validate request body size before invoking Zod / Gemini
  const bounded = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!bounded.ok) {
    return NextResponse.json(
      {
        error: bounded.error,
        code: bounded.status === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST",
      },
      { status: bounded.status, headers: NO_STORE_HEADERS },
    );
  }

  const parsedInput = IntakeRequestSchema.safeParse(bounded.data);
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

  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  // Pass API key via x-goog-api-key header (never in URL query string)
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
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

    return NextResponse.json(
      {
        lines: validated.data.lines,
        assumptionsNote: validated.data.assumptionsNote ?? "",
        remainingHourlyRequests: rl.remaining,
      },
      { headers: NO_STORE_HEADERS },
    );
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
