# Development Log

Chronological engineering log for **Burnline** (by Meterline), synced with [`BUILD_LOG.md`](BUILD_LOG.md) and git history.

## Day 1 — 2026-12-21
- **Focus:** Architecture, pricing research, deterministic cost engine, MVP end-to-end.
- **Shipped:** Researched late-2026 pricing, prompt caching, and batch API rules across 6 providers (19 models). Scaffolded Next.js 15 (`15.5.31`) + TypeScript + Tailwind CSS, built `src/lib/cost-engine.ts` (`downgrade → caching → batch → routing → Meterline 20%`), Gemini intake API with Zod validation + `$5/day` atomic cap, Neon Postgres + Resend lead capture, PII-stripped `/r/[id]` share pages with dynamic OG images, CSV import bonus, `/models` rate-card explorer, `/embed` widget, 16 initial Vitest tests, `.github/workflows/ci.yml`, and required docs.
- **Key fix:** Resolved Satori/`next/og` flex error on `/r/[id]/opengraph-image`.

## Day 2 — 2026-12-22
- **Focus:** Security hardening, real-world datasets, UI/UX polish.
- **Shipped:** Added `src/middleware.ts` (`415` JSON guard, same-origin CSRF `403`, COOP), 2-tier intake rate limiting, hashed per-email rate limit, byte-bounded JSON parsing (`413`), email HTML escaping, strict CSP/HSTS, 96-bit report IDs, `GET /api/reports/[id]` rate limit, HMAC-SHA256 `DELETE`, and trusted edge IP sanitization. Downloaded and cross-checked `6.17 MB` LiteLLM (`19/19` exact matches) and `973 KB` OpenRouter registries, added 51-row 2024–2026 pricing history, and processed/cleaned all 14 Parquet shards (`3.13 GB`) of `allenai/WildChat-1M` (`819,860` clean conversations, eliminating sequential sampling bias). Added advanced assumptions drawer, Markdown/CSV exports, custom sliders, FAQ accordions, and in-app `/book` scheduler.

## Day 3 — 2026-12-23
- **Focus:** Live API integration and `/book` persistence.
- **Shipped:** Connected live Gemini, Neon Postgres, Resend (`onboarding@resend.dev`), and 32-byte `REPORT_TOKEN_SECRET` via `.env`. Diagnosed and replaced deprecated `gemini-2.5-flash` and slow thinking-enabled `gemini-3.5-flash` (`12.4s`, `149` hidden thinking tokens) with `gemini-3.5-flash-lite` (`2.9s` — **4.3× faster**). Integrated full `POST /api/book` persistence (`review_requests` table, rate limits, honeypot, confirmation email, `?report=<id>` linking, 51/51 tests total) and added smooth page transitions (`src/app/template.tsx`) plus spacing fixes on `/book`.

## Day 4 — 2026-12-24
- **Focus:** Full browser QA, accessibility, Lighthouse, and screenshots.
- **Shipped:** Executed 8/8 end-to-end Chrome QA flows (including live Gemini intake, Neon persistence, PII-stripped `/r/[id]`, `/book`, `/models`, `/embed`, and the 3.13 GB WildChat-1M showcase). Fixed `@view-transition` console error (`0` app console errors), HTML5 `min={0} step={1}` numeric validation, literal backticks in `DeepSeek-R1`, wrapping/display glitches, and two contrast issues — achieving **`100 / 100 / 100 / 100`** mobile Lighthouse on `/` and `/models` (`100 / 100 / 100 / 90` on `/book`). Verified all 9/9 `PRICING_SOURCES.md` URLs return HTTP `200`, confirmed green CI, cleaned synthetic QA rows from Neon Postgres, captured 3 real desktop screenshots, and updated `README.md`, `TESTS.md`, and `PROMPTS.md`.

## Day 5 — 2026-12-25
- **Focus:** Documentation finalization and workspace relocation.
- **Shipped:** Relocated local repo to `D:\Projects\Credex`, drafted evidence-based `RETRO.md` Sections 1–4 directly from verified bugs, benchmarks, and prompt iterations (leaving personal ratings/hours unfabricated), and prepared Day 5 log updates.

## Day 6 — 2026-12-26
- **Focus:** Production deployment and submission readiness.
- **Shipped:** Deployed Burnline to production on Vercel at `https://meterline-burnline.vercel.app` (51s build), verified live functionality and `/api/health`, added the live URL and demo video link to `README.md`, and finalized all engineering/GTM docs plus `DEVLOG.md`. Early Dec 27 polish updated redirected/broken provider pricing & model links (`ResultsView.tsx`, `models.ts`, `historical-pricing.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`), fixed `metadataBase` / `resolveSafeSiteUrl` so live OG tags never emit `localhost:3000`, and synced **6 / 5** distinct commit days (`2026-12-21`, `2026-12-22`, `2026-12-23`, `2026-12-24`, `2026-12-26`, `2026-12-27`).
