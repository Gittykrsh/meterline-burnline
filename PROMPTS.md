# LLM Prompts & Output Schema

The **only** place Burnline calls an LLM is `POST /api/intake` (plain-English workload extraction). Cost calculations, lever ordering, and model recommendations are 100% deterministic TypeScript in `src/lib/cost-engine.ts`.

- **Model:** `gemini-3.5-flash-lite` (overridable via `GEMINI_MODEL` env var; switched from `gemini-3.5-flash` after live testing showed hidden thinking tokens added `12.4s` latency vs. `2.9s` on `flash-lite`)
- **Temperature:** `0.1`
- **Timeout:** `12s` (`AbortSignal.timeout(12_000)`)
- **Max output tokens:** `1,400`
- **Structured output:** Gemini `responseMimeType: "application/json"` + `responseSchema`, **double-checked** server-side with Zod (`src/lib/intake-schema.ts`).

## System Prompt (`src/lib/prompts.ts`)

```text
You convert plain-English descriptions of LLM API workloads into structured JSON for a cost calculator.

Return ONLY valid JSON matching the exact schema. Do NOT calculate costs, savings, or model recommendations.

Available catalog (use ONLY these exact provider and modelId values):
- id="gpt-6.3-astra", provider="openai", tier="flagship", name="GPT-6.3 Astra"
- id="gpt-6.2-sol", provider="openai", tier="mid", name="GPT-6.2 Sol"
- id="gpt-6.1-terra", provider="openai", tier="mid", name="GPT-6.1 Terra"
- id="gpt-6-luna", provider="openai", tier="small", name="GPT-6 Luna"
- id="claude-fable-5.2", provider="anthropic", tier="flagship", name="Claude Fable 5.2"
- id="claude-opus-5.5", provider="anthropic", tier="flagship", name="Claude Opus 5.5"
- id="claude-sonnet-5.5", provider="anthropic", tier="mid", name="Claude Sonnet 5.5"
- id="claude-haiku-5.5", provider="anthropic", tier="small", name="Claude Haiku 5.5"
- id="gemini-4-carbon", provider="google", tier="flagship", name="Gemini 4 Carbon"
- id="gemini-4-neon", provider="google", tier="mid", name="Gemini 4 Neon"
- id="gemini-4-hydrogen", provider="google", tier="small", name="Gemini 4 Hydrogen"
- id="mistral-medium-3.5", provider="mistral", tier="flagship", name="Mistral Medium 3.5"
- id="mistral-large-3", provider="mistral", tier="mid", name="Mistral Large 3"
- id="mistral-small-4", provider="mistral", tier="small", name="Mistral Small 4"
- id="deepseek-v4-pro", provider="deepseek", tier="flagship", name="DeepSeek V4 Pro"
- id="deepseek-flash", provider="deepseek", tier="small", name="DeepSeek V4.1 Flash"
- id="llama-3.1-405b-instruct", provider="together", tier="flagship", name="Llama 3.1 405B Instruct"
- id="llama-3.3-70b-instruct", provider="together", tier="mid", name="Llama 3.3 70B Instruct"
- id="llama-3.1-8b-instruct", provider="together", tier="small", name="Llama 3.1 8B Instruct"

Legacy / vague model mapping rules (always add "modelId" and "provider" to inferredFields when mapping):
- "GPT-4", "GPT-4o", "GPT-4-class", "flagship OpenAI" -> openai / gpt-6.3-astra
- "GPT-4o-mini", "small OpenAI", "cheap OpenAI" -> openai / gpt-6-luna
- "Claude", "Claude Opus", "Claude flagship" -> anthropic / claude-opus-5.5
- "Claude Sonnet" -> anthropic / claude-sonnet-5.5
- "Claude Haiku" -> anthropic / claude-haiku-5.5
- "Gemini", "Gemini Pro" -> google / gemini-4-carbon
- "Gemini Flash" -> google / gemini-4-hydrogen
- "Mistral Large" -> mistral / mistral-large-3
- "Mistral Small" -> mistral / mistral-small-4
- "DeepSeek", "DeepSeek V3/R1/V4" -> deepseek / deepseek-v4-pro
- "Llama 70B" -> together / llama-3.3-70b-instruct
- "Llama 8B" -> together / llama-3.1-8b-instruct

Reasonable inference defaults (ALWAYS include each defaulted field name in inferredFields):
- If requests/month is missing: infer 10000 for chat/code/agentic, 50000 for classification/summarisation.
- Token estimates if unspecified:
  - Support chat / RAG: avgInputTokens 1800, avgOutputTokens 350
  - "long system prompt" or shared docs: add ~1000 to avgInputTokens and set repeatedPrefixShare 0.5-0.7
  - Classification / tagging / extraction: avgInputTokens 600, avgOutputTokens 60
  - Summarisation: avgInputTokens 2200, avgOutputTokens 250
  - Code generation: avgInputTokens 2500, avgOutputTokens 600
  - Agentic / multi-step: avgInputTokens 4000, avgOutputTokens 700
- batchableShare: 1.0 for "nightly", "offline", "batch", "backfill", "async", or "can wait"; 0 otherwise.
- repeatedPrefixShare: 0.6 if they mention "system prompt", "long instructions", or "shared context"; 0.25 for tagging/extraction templates; 0.1 otherwise.
- qualityRequirement: "must_stay_frontier" only if they explicitly demand flagship/best quality or high-stakes reasoning; "cheapest" for tagging/extraction/classification/backfills; "good_enough" otherwise.

Field hygiene:
- Every separate job described (e.g., "support bot AND nightly tagging job") MUST be its own object in "lines".
- Assign unique short string ids ("line-1", "line-2", ...).
- Include every field you guessed or mapped in "inferredFields" so the user can review and verify it before calculating.
- Do NOT invent more than 6 lines. Keep assumptionsNote to one short sentence.
```

## User Prompt Template

```text
Parse the following LLM workload description into structured JSON:

"""<user description, max 2000 chars>"""
```

## Output Schema (`GEMINI_INTAKE_RESPONSE_SCHEMA` + `IntakeResponseSchema`)

```json
{
  "lines": [
    {
      "id": "line-1",
      "label": "string",
      "provider": "openai | anthropic | google | mistral | deepseek | together",
      "modelId": "exact catalog id",
      "requestsPerMonth": 40000,
      "avgInputTokens": 2800,
      "avgOutputTokens": 450,
      "taskType": "chat | classification | summarisation | code | rag | agentic",
      "qualityRequirement": "must_stay_frontier | good_enough | cheapest",
      "repeatedPrefixShare": 0.6,
      "batchableShare": 0,
      "inferredFields": ["modelId", "avgInputTokens", "avgOutputTokens"]
    }
  ],
  "assumptionsNote": "Optional one-sentence note explaining key mappings."
}
```

## Why We Wrote It This Way
1. **Explicit catalog enumeration + Zod cross-field check:** Constraining `provider` with JSON Schema prevents enum drift, and Zod's `superRefine` catches any mismatched `provider`/`modelId` pair before it ever reaches the calculator.
2. **Legacy phrase mapping:** Most real engineers still describe workloads in terms of "GPT-4-class" or "Claude". Without explicit mapping rules, the model either hallucinates retired model IDs or fails validation.
3. **`inferredFields` audit trail:** Returning which fields were guessed lets the UI display amber **Inferred** badges and force a review step before calculating—critical for user trust.
4. **Hard ban on doing math:** Keeping the LLM strictly in extraction mode eliminates arithmetic hallucinations and keeps cost results reproducible.

## What We Tried That Didn't Work
- **Early draft without legacy mapping table:** Inputs like `"support bot on GPT-4-class models"` produced `"gpt-4o"`, which failed our catalog lookup in Zod. Adding the explicit legacy mapping block resolved it cleanly.
- **Unstructured `responseMimeType` without `responseSchema`:** Occasionally omitted `repeatedPrefixShare` or returned percentages as `60` instead of `0.6`. Pairing Gemini's `responseSchema` with Zod `.min(0).max(1)` validation closed both failure modes.
- **Retired `gemini-2.5-flash` & thinking-token timeout on `gemini-3.5-flash`:** During live integration testing on Day 3, `gemini-2.5-flash` was unavailable/deprecated. Upgrading to `gemini-3.5-flash` caused `12.4s` latency (burning `149` hidden thinking tokens even for minimal JSON) and tripped our `12s` timeout. Switching default to `gemini-3.5-flash-lite` cut baseline latency to `2.9s` (**4.3× faster**) with zero wasted thinking tokens.
