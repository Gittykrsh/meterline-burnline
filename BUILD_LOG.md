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
**Shipped today:** Completed a security hardening pass across API routes and headers (`src/lib/security.ts`): moved `GEMINI_API_KEY` from `?key=` query string to the `x-goog-api-key` header, added strict byte-bounded JSON parsing (`8 KB` on `/api/intake`, `32 KB` on `/api/reports` returning HTTP `413`), added HTML escaping and `http(s):` URL sanitization in Resend email templates, blocked spoofed `Origin` header poisoning in emailed share links, added `Cache-Control: no-store`, `Strict-Transport-Security`, and `Content-Security-Policy` headers (keeping `/embed` frameable only), tightened prompt-injection guardrails in `src/lib/prompts.ts`, audited runtime deps with `npm audit --omit=dev`, and added 5 security unit tests (`tests/security.test.ts`, 25/25 total).
**Learned:** Running `npm audit --omit=dev` flagged `zod@3` memory exhaustion on huge collections (`GHSA-mrhx-c7xc-m3w5`) and build-time `postcss` inside `next@15`; adding strict byte caps at the API boundary mitigates the Zod risk cleanly without a breaking major upgrade right before launch.
**Stuck on:** Waiting to configure live Vercel, Neon Postgres, Gemini API, and Resend credentials directly in Vercel Environment Variables, plus schedule the 3 real customer conversations.
**Tomorrow:** Deploy live on Vercel, run real plain-English prompts against Gemini Flash, capture screenshots, and conduct/log customer interviews.

## Day 3 — 2026-12-23
**Hours worked:** _TBD_
**Shipped today:** _Fill in honestly at end of Day 3._
**Learned:** _TBD_
**Stuck on:** _TBD_
**Tomorrow:** _TBD_

## Day 4 — 2026-12-24
**Hours worked:** _TBD_
**Shipped today:** _Fill in honestly at end of Day 4._
**Learned:** _TBD_
**Stuck on:** _TBD_
**Tomorrow:** _TBD_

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
