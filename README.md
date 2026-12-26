# Burnline — Free LLM API Cost Optimizer (by Meterline)

[![CI](https://github.com/Gittykrsh/meterline-burnline/actions/workflows/ci.yml/badge.svg)](https://github.com/Gittykrsh/meterline-burnline/actions/workflows/ci.yml)

Burnline helps engineers and founders stop overpaying for LLM API calls. Describe your workload in plain English (or fill the structured form), compare 19 current models across 6 providers, and get an instant, deterministic breakdown of model downgrades, prompt caching, batch pricing, smart routing, and Meterline's assumed 20% committed-use discount.

**Live URL:** https://meterline-burnline.vercel.app
**Demo Video:** https://drive.google.com/file/d/1tcUNV7Qtqb-hQrML_W_R_AXy98MNod8I/view?usp=sharing

## Screenshots

1. **Home, plain-English AI intake & interactive calculator (`/`):**
   ![Burnline home page and calculator](docs/screenshots/01-home.png)
2. **19-model rate card, 3.13 GB WildChat-1M benchmark & 2024–2026 history (`/models`):**
   ![Burnline model rate card and benchmarks](docs/screenshots/02-models.png)
3. **15-minute workload review scheduler (`/book`):**
   ![Burnline review scheduler](docs/screenshots/03-book.png)

## Features

- **6 providers, 19 models** (verified 2026-12-21): OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Meta Llama on Together AI.
- **Plain-English intake (only AI call):** Gemini Flash parses natural language into structured JSON, double-checked with Zod, with amber **Inferred** badges for review before calculating. Fails gracefully to the manual form if AI is down, timed out, over cap, or disabled.
- **Deterministic cost engine:** Strict non-overlapping lever order (`downgrade → caching → batch → routing → Meterline 20%`). Zero double-counting.
- **Honest edge states:** Highlights Meterline call booking when savings exceed `$1,000/mo`; skips inflated pitches and offers price-drop alerts when savings are `<$50/mo`.
- **Lead capture & abuse protection:** Email asked strictly *after* results. Per-IP rate limiting, 2,000-char max input, and a hard `$5.00/day` LLM spend cap.
- **Shareable public URLs (`/r/[id]`):** Strips email and company name at the database query layer, includes one-click Copy / X / LinkedIn share buttons, and generates dynamic Open Graph images for both `/` and `/r/[id]`.
- **Bonus — CSV Usage Import:** Client-side upload for OpenAI, Anthropic, or generic Burnline CSV exports (with a downloadable sample template), aggregating rows by model and flagging inferred fields for review before calculating.
- **Bonus — Model Explorer (`/models`) & Embeddable Widget (`/embed` + `public/embed.js`):** Interactive filterable/sortable 19-model rate card with official source links, 2024–2026 historical pricing, LiteLLM/OpenRouter cross-checks, the cleaned 3.13 GB WildChat-1M benchmark, plus a drop-in `<script>` tag bloggers can embed in posts.
- **Persistent 15-min review scheduler (`/book`):** Saves review requests (`POST /api/book`) to Neon Postgres (`review_requests`), links shared reports via `?report=<id>`, enforces rate limits + honeypot, and sends HTML-escaped confirmation emails via Resend.

## Quick Start

### 1. Install & run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000. The app works out of the box even with no API keys set (manual form + local in-memory fallback store + deterministic engine).

### 2. Verify code quality

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### 3. Deploy to Vercel

1. Push this repo to GitHub and import it into Vercel.
2. Provision a **Neon Serverless Postgres** database and run `db/schema.sql` (tables are also auto-created lazily on first request).
3. Configure the environment variables below in Vercel Project Settings.
4. Set `NEXT_PUBLIC_SITE_URL` to your deployed `https://...` domain so share URLs and Open Graph tags resolve properly.

## Environment Variables

| Variable | Required? | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Prod | `http://localhost:3000` | Base URL for share links and OG metadata |
| `GEMINI_API_KEY` | Optional | — | Server-side key for plain-English intake |
| `GEMINI_MODEL` | Optional | `gemini-3.5-flash-lite` | Gemini model ID for extraction |
| `AI_INTAKE_ENABLED` | Optional | `true` | Kill-switch (`false` disables AI intake cleanly) |
| `LLM_DAILY_CAP_USD` | Optional | `5.00` | Hard daily LLM spend cap (clamped to `≤$5.00`) |
| `INTAKE_RATE_LIMIT_PER_HOUR` | Optional | `10` | Per-IP hourly rate limit on `/api/intake` |
| `DATABASE_URL` | Prod | — | Neon Postgres connection string |
| `RESEND_API_KEY` | Optional | — | Transactional email API key (Resend) |
| `RESEND_FROM_EMAIL` | Optional | `Burnline <onboarding@resend.dev>` | Verified sender address in Resend |
| `REPORT_TOKEN_SECRET` | Prod | — | 32-byte secret for HMAC-signed delete links |
| `REPORT_RATE_LIMIT_PER_HOUR` | Optional | `10` | Per-IP hourly rate limit on `/api/reports` |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Optional | `/book` | Booking link shown when savings `>$1,000/mo` |

## Decisions (5 Trade-offs)

1. **Deterministic TypeScript engine instead of LLM-generated math:** LLMs routinely double-count discounts, confuse cached vs. uncached token pricing, and produce inconsistent runs. Restricting Gemini strictly to natural-language intake makes every dollar figure reproducible, testable, and auditable.
2. **Next.js App Router + Vercel over a separate SPA + API server:** Colocating SSR pages, server-only API routes, and `next/og` dynamic Open Graph images in one typed repo cuts deployment friction and guarantees secret keys never touch the client bundle.
3. **Zero-dependency CSS/SVG bar chart over Recharts/Chart.js:** Shipping a lightweight semantic stacked bar chart keeps the client bundle small for high mobile Lighthouse Performance scores while supporting crisp accessibility labels.
4. **Strict non-overlapping lever order (`downgrade → caching → batch → routing → committed`):** Applying caching/batch to a model you just recommended replacing inflates savings. Computing each lever only against remaining spend guarantees exact mathematical additivity.
5. **Conservative fallback pricing for DeepSeek & Together AI:** DeepSeek's API charges peak/off-peak rates and has no batch API; Together AI's serverless Llama tier omits prompt caching and batch discounts. Modelling peak rates conservatively and disabling unsupported levers earns engineer trust over inflated savings numbers.

## Project Docs

| File | Contents |
| :--- | :--- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | System diagram, data flow, stack justification, cost/latency caps, 10k/day scaling |
| [`BUILD_LOG.md`](BUILD_LOG.md) | 6-day chronological build log |
| [`RETRO.md`](RETRO.md) | Post-build retrospective & AI tool disclosure |
| [`TESTS.md`](TESTS.md) | Inventory of all 51 automated Vitest tests |
| [`PRICING_SOURCES.md`](PRICING_SOURCES.md) | Official provider pricing URLs & verification dates |
| [`MODEL_TIERS.md`](MODEL_TIERS.md) | Quality tier placements per task type with benchmark links |
| [`PROMPTS.md`](PROMPTS.md) | Gemini extraction system prompt, JSON schema & iterations |
| [`GTM.md`](GTM.md) | Target user, distribution channels & 30-day launch plan |
| [`UNIT_ECONOMICS.md`](UNIT_ECONOMICS.md) | LTV, CAC, conversion funnel & $1M ARR math |
| [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) | Real user interview notes |
| [`LANDING_COPY.md`](LANDING_COPY.md) | Hero copy, CTA, mocked social proof & FAQ |
| [`METRICS.md`](METRICS.md) | North Star metric, input metrics & instrumentation plan |
