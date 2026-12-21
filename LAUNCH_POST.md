# Launch Post (Bonus)

Ready-to-publish announcement drafts for **Burnline** (by Meterline).

## Option 1: X / Twitter Thread

**Tweet 1 (Hook)**
Most teams pick one flagship LLM at launch and never revisit it.
Then their monthly API bill hits $8k+ because they're sending nightly ticket-tagging jobs to a frontier model with zero caching or batching.

I built **Burnline** — a free, no-login LLM API cost optimizer with zero double-counting: [URL]

**Tweet 2 (How it works)**
Drop in a plain-English description (or upload an OpenAI/Anthropic usage CSV).

- Gemini Flash extracts structured fields and marks every guessed value **Inferred** for you to review first.
- All math is 100% deterministic TypeScript — zero AI hallucinations on dollars.

**Tweet 3 (Why trust the numbers)**
Most calculators inflate savings by stacking caching discounts on top of a model you just recommended replacing.

Burnline applies levers in strict order:
1. Model downgrade (cheapest eligible for your quality tier)
2. Prompt caching (on the *new* model, checking min token thresholds)
3. Batch API (24h, only where supported)
4. Smart routing (explicit easy-traffic split)
5. Meterline's assumed flat 20% committed discount (shown separately)

**Tweet 4 (Honesty)**
If you're already well-optimized (<$50/mo left to save), Burnline says so plainly instead of inventing savings, and offers a price-drop alert instead.

**Tweet 5 (Shareable CTA)**
19 models across 6 providers (OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Llama on Together AI), all cited to official rate cards.

Every saved report gets a stripped-PII share link with a dynamic savings preview card. Try it free (no login): [URL]

---

## Option 2: Show HN Post

**Title:** `Show HN: Burnline – Deterministic LLM API cost optimizer across 6 providers`

**Body:**
I built Burnline (for a fictional company assignment, Meterline) because every LLM cost calculator I tried either relied on stale prices, double-counted caching on replaced models, or locked results behind an email gate.

How it works:
- **No login required**, email is only asked *after* you see your results (to save/share a public link with email & company name stripped at the SQL layer).
- **Plain-English intake OR CSV import:** Optional Gemini Flash parser (capped at $5/day, fails gracefully to the manual form) extracts structured workload lines and highlights inferred fields before calculation. You can also upload OpenAI/Anthropic usage CSVs locally in your browser.
- **Deterministic cost engine:** Covers 19 current models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Meta Llama (Together AI). Levers apply in strict non-overlapping order (`downgrade → caching → batch → routing → committed capacity`). DeepSeek peak rates are modelled conservatively and unsupported features (e.g., DeepSeek batch, Together serverless caching) yield `$0`.
- **Source-cited:** Every rate card link and quality-tier placement is published in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.

Feedback welcome — especially on task-type quality tiers and whether the caching hit-rate assumptions (95% hit / 5% cold write) match what you see in production.
