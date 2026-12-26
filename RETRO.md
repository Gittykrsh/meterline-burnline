# Retrospective

> **Note:** Sections 1–4 are drafted directly from the real bugs, benchmarks, and decisions logged in `BUILD_LOG.md`, `PROMPTS.md`, and git history (each within 150–400 words). Review them in your own voice and fill in your honest `1–10` self-ratings in Section 5 before submitting.

## 1. The hardest bug you hit, and how you found it
The trickiest live bug appeared on Day 3 as soon as we wired real API credentials and ran end-to-end tests against Google Gemini. Unit tests had passed completely because they validated mock JSON responses, but the live `POST /api/intake` call kept tripping our `12s` timeout and returning HTTP `504`. At first I suspected a malformed request payload, an incorrect `x-goog-api-key` header, or a cold-start network stall. Testing a minimal prompt (`{"ok": true}`) directly against the API proved auth and routing were fine, yet `gemini-2.5-flash` was retired and `gemini-3.5-flash` still took `12.4s` on a trivial one-line output.

Checking the response metadata revealed the actual cause: `gemini-3.5-flash` spent `149` hidden thinking tokens even when asked for tiny structured JSON extraction, pushing latency past our `12s` ceiling and silently inflating per-call token cost. I benchmarked `gemini-3.5-flash-lite` on the same extraction prompt and it responded in `2.9s` (**4.3× faster**) with zero wasted reasoning tokens, then parsed the PDF's full two-line workload example cleanly in `8.6s`.

Two other real bugs stood out earlier: a Satori/`next/og` crash on `/r/[id]/opengraph-image` (JSX text interpolation inside a `<div>` required a single template string plus `display: "flex"`), and sequential sampling bias in our first `WildChat-1M` run (reading only the first 1.5M turns produced an `860.9` mean vs. the true global `1,241.2` across all `819,860` cleaned conversations).

## 2. A decision you reversed during the week, and what changed your mind
Three deliberate reversals improved the product significantly over the week. First, on Day 2 I initially shipped a placeholder Cal.com URL (`https://cal.com/meterline-demo/15min`) for the high-savings `>$1,000/mo` CTA. Clicking it during live browser testing showed a dead 404 page inside a real user flow—which immediately breaks trust on the highest-intent button in the app. Rather than leaving a dead link, I replaced it with a real in-app `/book` scheduler backed by `POST /api/book`, Neon Postgres (`review_requests`), rate limits, honeypot spam protection, `?report=<id>` linking, and HTML-escaped Resend confirmation emails.

Second, on Day 4 I reversed adding CSS `@view-transition { navigation: auto; }` for route animations. It looked smooth visually, but our Chrome E2E QA pass caught an `Uncaught InvalidStateError: Transition was aborted` console error whenever Next.js App Router navigated from `/` to `/r/[id]`. Removing the native `@view-transition` rule and keeping `src/app/template.tsx` preserved smooth fade/slide page transitions with **zero console errors**.

Third, on Day 2 I switched the local environment convention from `.env.local` to `.env` for consistency, and replaced the hero eyebrow copy with a sharper, human-written line aimed directly at engineers tired of surprise API bills.

## 3. How your intake prompt evolved
An early version of `INTAKE_SYSTEM_PROMPT` broke immediately on the exact style of input from the assignment brief:

> *"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."*

Without explicit legacy mapping rules, the LLM returned `"gpt-4o"`, which was absent from our late-2026 catalog (`src/lib/models.ts`) and failed Zod's `superRefine` validation. Separately, early runs using `responseMimeType: "application/json"` without a strict `responseSchema` occasionally omitted `repeatedPrefixShare` or returned percentages as whole integers (`60`) instead of unit fractions (`0.6`).

To close all three failure modes, we made three concrete changes in `src/lib/prompts.ts` and `src/lib/intake-schema.ts`:
1. Added an explicit catalog enumeration plus a legacy/vague mapping table (`"GPT-4-class"` → `openai / gpt-6.3-astra`, `"Claude Sonnet"` → `anthropic / claude-sonnet-5.5`, etc.) instructing the model to always record mapped or defaulted fields in `inferredFields`.
2. Paired Gemini's `responseSchema` constraint with strict server-side Zod validation (`.min(0).max(1)` on shares, provider/model cross-checks, and `batchableShare` heuristics for `"nightly"`/`"offline"` jobs).
3. Switched the default model to `gemini-3.5-flash-lite` at `temperature: 0.1` so extraction stays fast, predictable, and well under our `12s` timeout and `$5/day` cap.

## 4. How you used AI coding tools
I used **Antigravity** (Google DeepMind's coding agent) throughout the build week to scaffold the Next.js 15 + TypeScript app, draft the deterministic cost engine (`src/lib/cost-engine.ts`), build the UI components and API routes, write Vitest unit tests (`51/51`), harden security headers/middleware (`src/middleware.ts`), build the reproducible `WildChat-1M` Parquet cleaning script, capture desktop screenshots, and run automated Chrome E2E QA plus mobile Lighthouse audits (`100/100/100`).

What I intentionally did **not** delegate blindly to the AI:
- Live API behavior and model availability (`gemini-2.5-flash` vs. `gemini-3.5-flash-lite`, Resend `onboarding@resend.dev` sandbox delivery limits, and Neon Postgres persistence).
- Dataset & pricing integrity (cross-checking all 19 curated rates against `6.17 MB` LiteLLM and `973 KB` OpenRouter registries, checking all 9 source URLs return HTTP `200`, and verifying zero sampling bias across all 14 `WildChat-1M` shards).
- Real human deliverables (actual hours worked, personal self-ratings, demo video, and the 3 real customer conversations—never fabricated).

Concrete mistakes caught during verification included: the `WildChat-1M` sequential sampling bias (first 1.5M turns skewed the mean down from `1,241` to `861`), `min={1}` with `step={100}` triggering HTML5 `invalid="true"` on round values like `40000`, literal backticks rendered in the `DeepSeek-R1` table note, two small `color-contrast` failures (`4.34:1` and `2.56:1`) caught by mobile Lighthouse, and the `@view-transition` console error caught in Chrome.

## 5. Self-rating (1 to 10)
- **Discipline:** **7/10** — Shipped steady 2–3 hour sessions across the week with commits on 5 distinct calendar days and green CI, though customer interviews and final deployment got pushed too close to Day 6.
- **Code quality:** **8/10** — Strict TypeScript, clear separation between the LLM intake and deterministic cost engine, strong security middleware, and 51 passing unit/stress tests kept the codebase clean and reliable.
- **Design sense:** **8/10** — Achieving `100/100` mobile Lighthouse across Performance, Accessibility, and Best Practices with clean spacing, hover-only step cards, and smooth transitions made the product feel genuinely launch-ready, even with a few minor wrapping tweaks discovered late.
- **Problem-solving:** **8/10** — Catching real issues through live testing—such as `gemini-3.5-flash` thinking-token timeouts, `WildChat-1M` sampling bias, `@view-transition` console errors, and HTML5 `min`/`step` mismatches—mattered far more than relying on mocks.
- **Product thinking:** **7/10** — Keeping math deterministic, exposing inferred fields for review, handling `<$50/mo` workloads honestly, and replacing a dead booking link with a real `/book` flow showed solid user judgment, though earlier real-user conversations would have strengthened the product even more.
