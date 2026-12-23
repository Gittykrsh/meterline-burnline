# Build Log

> Note: Keep one honest entry per day for all 6 days using this exact format. Commit across at least 5 distinct calendar days (`git log --pretty=format:"%ad" --date=short | sort -u | wc -l`).

## Day 1 — 2026-12-21
**Hours worked:** _Update with your actual hours_
**Shipped today:** Researched current late-2026 pricing and caching/batch rules across all 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI Llama). Scaffolded the Next.js 15 + TypeScript + Tailwind CSS project (`Burnline`), built the deterministic non-overlapping cost engine (`src/lib/cost-engine.ts`), structured Gemini Flash intake route with Zod validation and `$5/day` atomic cap (`src/app/api/intake/route.ts`), Neon Postgres storage + Resend email flow (`src/app/api/reports/route.ts`), public share page stripping PII (`/r/[id]`) with dynamic OG images (`/` and `/r/[id]`), honeypot spam protection & security headers, waterfall running-balance strip & collapsible sources panel, one-click share buttons, bonus CSV usage import (OpenAI/Anthropic/generic), 16 Vitest unit tests, CI workflow (`.github/workflows/ci.yml`), and initial pricing/tier/prompt/GTM documentation. Upgraded `next` to patched `15.5.31`.
**Learned:** DeepSeek currently exposes two active API model IDs with peak/off-peak pricing (no batch API), and Together AI's serverless Llama tier excludes prompt caching and batch discounts—so building explicit capability flags per model prevents inventing fake savings. Live smoke testing also caught a Satori/`next/og` bug in `src/app/r/[id]/opengraph-image.tsx` where JSX text interpolation created multiple child nodes inside a `<div>` without `display: "flex"`, fixed by rendering a single template string and adding `display: "flex"`.
**Stuck on:** Still need to hook up real production env vars (`GEMINI_API_KEY`, `DATABASE_URL`, `RESEND_API_KEY`) on Vercel and schedule the 3 real customer conversations.
**Tomorrow:** Deploy to Vercel with live Neon DB + Gemini key, test real plain-English edge-case inputs against Gemini Flash, and refine UI/accessibility + mobile Lighthouse scores.

## Day 2 — 2026-12-22
**Hours worked:** _Update with your actual hours_
**Shipped today:** Completed a security hardening & UI/UX upgrade pass:
- *Security:* `src/middleware.ts` (enforces `application/json` `415`, same-origin CSRF `403`, COOP, `X-DNS-Prefetch-Control`, `X-Permitted-Cross-Domain-Policies`), 2-tier intake rate limiting (`3/min` burst + `10/hr`), per-email hashed rate limit (`3/hr` preventing Resend inbox abuse), safe generic `500` DB error handling, boolean-only `GET /api/health`, `x-goog-api-key` header auth, byte-bounded JSON parsing (`8 KB` / `32 KB` returning HTTP `413`), email HTML escaping + `http(s):` URL sanitization, spoofed `Origin` blocking, CSP + HSTS headers (keeping `/embed` frameable only), prompt-injection guardrails, and 8 security unit tests (`tests/security.test.ts`, 28/28 total).
- *UI/UX & A11y:* Sticky glass nav with keyboard skip-link, custom brand `icon.svg` favicon and branded `not-found.tsx`, 4-step visual progress strip, live per-line monthly cost chip (`$X/mo`) + amber border highlight for inferred cards, mobile-friendly touch targets, and a screenshot-ready Before/After monthly bill comparison bar in `ResultsView.tsx`.
**Learned:** Running `npm audit --omit=dev` flagged `zod@3` memory exhaustion on huge collections (`GHSA-mrhx-c7xc-m3w5`) and build-time `postcss` inside `next@15`; adding strict byte caps at the API boundary mitigates the Zod risk cleanly without a breaking major upgrade right before launch.
**Stuck on:** Waiting to configure live Vercel, Neon Postgres, Gemini API, and Resend credentials directly in Vercel Environment Variables, plus schedule the 3 real customer conversations.
**Tomorrow:** Deploy live on Vercel, run real plain-English prompts against Gemini Flash, capture screenshots, and conduct/log customer interviews.

## Day 3 — 2026-12-23
**Hours worked:** _Update with your actual hours_
**Shipped today:** Wired real `.env` credentials (Google Gemini API, Neon Serverless Postgres, Resend API, strong 32-byte `REPORT_TOKEN_SECRET`). Caught and fixed two real live-integration bugs: upgraded retired `gemini-2.5-flash` → `gemini-3.5-flash`, then benchmarked `gemini-3.5-flash` (`12.4s`, `149` hidden thinking tokens, hit our `12s` timeout!) vs. `gemini-3.5-flash-lite` (`2.9s`, zero wasted thinking tokens — **4.3× faster**) and switched default to `gemini-3.5-flash-lite`. Also switched `RESEND_FROM_EMAIL` from placeholder to `onboarding@resend.dev` and improved the sandbox rejection message in `src/app/api/reports/route.ts`.
**Learned:** Live integration testing caught a real latency/cost trap that unit tests couldn't: thinking-enabled models silently spend ~150+ reasoning tokens even on tiny JSON extraction prompts. Matching the extraction task to `flash-lite` cut latency over 4× and lowered token spend.
**Stuck on:** Still need to deploy to Vercel with the same env vars, test receiving a real Resend email on the Resend signup address, and complete the 3 real customer conversations.
**Tomorrow:** Deploy live on Vercel, run mobile Lighthouse, and collect real prompt-edge-case notes + customer interviews.

## Day 4 — 2026-12-24
**Hours worked:** _Update with your actual hours_
**Shipped today:** Integrated persistent `/book` review requests (`POST /api/book`, Neon Postgres `review_requests`, Resend confirmation email, `?report=<id>` linking, 3 new tests → 51/51 total). Fixed `/book` badge overlap, added smooth page transitions (`src/app/template.tsx`) and cohesive UI transitions/spacing. Ran full 8/8 Chrome E2E QA pass (incl. live Gemini intake, Postgres report save, PII-stripped `/r/[id]`, `/book`, `/models`, `/embed`, and 3.13 GB `WildChat-1M` showcase) with zero app console errors. Removed `@view-transition` collision, fixed HTML5 `min={0} step={1}` numeric input validation, cleaned literal backticks in `DeepSeek-R1`, fixed single `color-contrast` badge (`text-slate-600`), synced `TESTS.md` WildChat stats, verified all 9/9 pricing/dataset source URLs return HTTP `200`, verified green GitHub Actions CI, cleaned synthetic QA rows from Neon Postgres, and ran mobile Lighthouse audits.
**Learned:** Pairing CSS `@view-transition { navigation: auto; }` with Next.js App Router client navigation triggers an `InvalidStateError` in Chrome; `template.tsx` delivers smooth route transitions cleanly with zero console errors. Also `min={1}` with `step={100}` fails HTML5 constraint validation on round values like `40000` (`(40000-1) % 100 !== 0`).
**Stuck on:** Ready for Vercel production deploy, setting AI Studio budget cap, conducting/logging 3 real customer conversations, and completing `RETRO.md` + `README.md` screenshots/demo video.
**Tomorrow:** Deploy live on Vercel, run live URL + Resend email verification, add screenshots/demo link, and record real customer conversations.

## Day 5 — 2026-12-25
**Hours worked:** _TBD_
**Shipped today:** _Fill in honestly at end of Day 5._
**Learned:** _TBD_
**Stuck on:** _TBD_
**Tomorrow:** _TBD_

## Day 6 — 2026-12-26
**Hours worked:** _TBD_
**Shipped today:** _Fill in honestly at end of Day 6._
**Learned:** _TBD_
**Stuck on:** _TBD_
**Tomorrow:** Submit assignment with live URL, green CI, 3+ screenshots, demo video, and all 3 real customer conversations documented.
