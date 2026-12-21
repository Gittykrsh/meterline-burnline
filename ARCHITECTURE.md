# Architecture

Burnline is a single-repository **Next.js 15 (App Router) + TypeScript** web application designed around one core boundary: **AI only extracts user intent; deterministic code owns all math, persistence, and recommendations.**

## System Diagram

```mermaid
flowchart LR
  User["Visitor (Browser)"] --> UI["Next.js Client UI<br/>(BurnlineApp + localStorage)"]
  UI -->|"POST /api/intake<br/>(max 2000 chars)"| Intake["Intake API Route"]
  Intake --> Guard["Rate Limit +<br/>Daily $5 Spend Cap"]
  Guard -->|"REST + JSON Schema"| Gemini["Google Gemini API<br/>(server-side only)"]
  Gemini -->|"JSON"| Zod["Zod Validator<br/>(cross-field checks)"]
  Zod -->|"lines + inferredFields"| UI
  UI -->|"Review/Edit -> Calculate"| Engine["Deterministic Cost Engine<br/>(src/lib/cost-engine.ts)"]
  UI -->|"POST /api/reports<br/>(after results)"| Reports["Reports API Route"]
  Reports --> Engine
  Reports --> DB["Neon Serverless Postgres<br/>(reports, rate_limits, llm_daily_spend)"]
  Reports --> Email["Resend Email API<br/>(report link)"]
  Viewer["Public Visitor / Crawler"] --> Share["GET /r/[id]<br/>(email & company stripped)"]
  Share --> DB
  Share --> OG["/r/[id]/opengraph-image<br/>(next/og PNG)"]
```

## Data Flow: Plain-English Input to Final Report

1. **Optional intake:** Visitor types a description (up to 2,000 chars) and clicks **Parse into form**.
2. **Guarded extraction (`POST /api/intake`):**
   - Checks `AI_INTAKE_ENABLED` kill-switch and `GEMINI_API_KEY`.
   - Enforces per-IP hourly limit (`INTAKE_RATE_LIMIT_PER_HOUR`, default `10/hr`).
   - Atomically reserves a conservative worst-case USD estimate in `llm_daily_spend` against `LLM_DAILY_CAP_USD` (hard-clamped to `≤$5.00`).
   - Calls Gemini REST `generateContent` with `responseMimeType: "application/json"`, `responseSchema`, `temperature: 0.1`, and a `12s` timeout.
   - Reconciles actual token cost from `usageMetadata`.
   - Validates JSON via `parseAndValidateIntakeJson` (strips fences, checks Zod schema + valid `provider`/`modelId` pairs).
3. **Human-in-the-loop review:** Extracted lines populate the manual form with amber **Inferred** badges. No cost is calculated until the user reviews/edits and clicks **Calculate cost breakdown**. Any LLM failure falls back cleanly to the manual form.
4. **Deterministic calculation:** `calculateWorkload()` runs locally in the browser for instant feedback, applying levers in strict order (`downgrade → caching → batch → routing → Meterline 20%`).
5. **Lead capture & sharing (`POST /api/reports`):** After viewing results, the user enters email (+ optional company, role, spend band, price-drop alert flag). The server **recomputes the summary deterministically** (never trusting client totals), persists it to Neon Postgres, sends a Resend email, and returns a unique `/r/[id]` share URL.
6. **Public read & OG preview (`/r/[id]`):** Queries Postgres selecting **only** `id`, `created_at`, `workload_json`, and `summary_json`—so `email` and `company` never leave the database layer. `opengraph-image.tsx` renders a 1200×630 PNG showing annual/monthly savings for X, Slack, and LinkedIn previews.

## Why This Stack

- **Next.js App Router + TypeScript (strict):** Combines SSR metadata, API routes, and `next/og` dynamic OG image generation in one deployable unit with strong end-to-end typing.
- **Direct `fetch` to Gemini & Resend (no heavy SDKs):** Smaller cold starts, zero hidden retries, explicit `AbortSignal.timeout`, and direct access to `usageMetadata` for accurate daily spend accounting.
- **Neon Serverless Postgres (`@neondatabase/serverless`):** Real durable SQL over HTTP with zero native binary friction on serverless functions; clean in-memory fallback for zero-config local dev.
- **Tailwind CSS + custom CSS/SVG charts:** Fast initial paint and crisp mobile Lighthouse scores without shipping large charting libraries.

## Keeping LLM Cost & Latency Bounded

- **Strict single-call surface:** Only `/api/intake` touches an LLM; all calculations and share pages execute zero AI calls.
- **Input & output caps:** 2,000-character input cap, `maxOutputTokens: 1400`, `12s` hard timeout.
- **Atomic daily spend cap (`≤$5.00/day`):** Pre-call reservation prevents concurrent bursts from racing past `$5/day`; post-call reconciliation refunds unused margin. On failure/timeout, the reservation is refunded.
- **Per-IP rate limiting:** 10 req/hour on both `/api/intake` and `/api/reports` (fixed-window SQL upsert).
- **Kill-switch:** `AI_INTAKE_ENABLED=false` disables the LLM immediately while leaving the manual calculator 100% operational.

## What I'd Change for 10,000 Reports a Day

1. **Redis rate limiting & caching (Upstash):** Offload hot `rate_limits` and `llm_daily_spend` writes from Postgres to atomic Redis counters to avoid row contention.
2. **Async email queue:** Move Resend delivery off the `POST /api/reports` request path into a background queue (e.g., QStash / Inngest) with retries and dead-letter handling.
3. **CDN-cached OG images & report pages:** Render `/r/[id]` as immutable static/ISR pages (since report snapshots are frozen at creation) and cache generated OG PNGs at the edge.
4. **Provider rate-card versioning:** Store `pricing_versions` in Postgres with a `version_id` on every report so automated price-drop jobs can diff old vs. new costs and email opted-in users.
5. **Observability & abuse controls:** Add structured telemetry (Sentry/OpenTelemetry), Cloudflare Turnstile on repeated intake calls, and prompt-caching on the static system prompt.
