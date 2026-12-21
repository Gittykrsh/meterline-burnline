# Metrics Plan

Burnline is a **lead-generation and diagnostic tool** that most engineering teams run a few times a year (after a bill spike or before a renewal). Optimizing for Daily Active Users (DAU) would measure the wrong thing and encourage gimmicks.

## North Star Metric
**Qualified High-Savings Reports Created per Month** — unique saved reports where potential savings exceed **`$1,000/month`** (excluding test/internal runs).

**Why:** This metric directly captures both halves of the product promise:
1. A real engineer trusted the calculator enough to calculate, review, and save their report with a work email.
2. The workload is large enough for Meterline's committed-use capacity and routing gateway to be genuinely valuable (matching the unit economics in `UNIT_ECONOMICS.md`).

## 3 Input Metrics That Drive It
1. **Audit Completion Rate** (`completed_calculations / landing_visitors`): Tracks whether the plain-English intake and manual form remove friction quickly enough for cold visitors from HN/X to finish an audit.
2. **Report Save Rate (post-results)** (`saved_reports / completed_calculations`): Measures **trust in the output**. If users calculate savings but refuse to enter their email for a permanent link, either the math feels unbelievable or the sharing loop isn't compelling enough.
3. **Share-to-New-Audit K-factor** (`new_audits_from_r_id_clicks / shared_reports`): Measures whether the stripped-PII `/r/[id]` page and dynamic OG image actually act as a growth loop inside Slack channels, board decks, and X threads.

*(Secondary operational guardrail: Plain-English Intake Success Rate — % of `/api/intake` calls returning valid Zod-checked JSON without falling back to manual entry.)*

## What I'd Instrument First
Lightweight, privacy-friendly product events (e.g., PostHog or Plausible + server logs — zero PII inside event properties):
1. `intake_parsed` / `intake_fallback` (with error code: `TIMEOUT`, `DAILY_CAP_HIT`, `INVALID_LLM_OUTPUT`)
2. `calculation_completed` (properties: `line_count`, `tier`: `low|standard|high`, `used_ai_intake`: boolean)
3. `report_saved` (properties: `tier`, `alert_opt_in`: boolean)
4. `share_page_viewed` (property: `referrer_domain`)
5. `meterline_cta_clicked` (booked call intent on `>$1,000/mo` reports)

## What Number Would Make Me Change Direction
- If **Audit Completion Rate < 20%** after 200+ visitors: the form still demands too much guesswork (prioritize CSV usage import from OpenAI/Anthropic consoles).
- If **Report Save Rate < 5%** on completed audits `>$1,000/mo`: engineers don't trust the recommendations (ship the Live Spot-Check bonus comparing real prompt outputs side-by-side).
- If **`intake_fallback > 15%`**: prompt/model reliability is hurting first impressions (tighten prompt or switch intake provider).
