# Pricing Sources

Every price in `src/lib/models.ts` traces to an official provider pricing page verified on **2026-12-21**. Standard short-context, global-region, pay-as-you-go rates are used unless noted otherwise.

## OpenAI
- GPT-6.3 Astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6.2 Sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6.1 Terra: input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching: write 1.25× base input (30-min retention) / read $0.40 (`gpt-6.3-astra`), $0.10 (`gpt-6.2-sol`), $0.05 (`gpt-6.1-terra`), $0.01 (`gpt-6-luna`) per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Batch API: 50% discount on input, cached input, and output tokens (24h window) — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Note: Rates above apply to short-context requests (≤272K input tokens).

## Anthropic
- Claude Fable 5.2: input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Opus 5.5: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Haiku 5.5 (≤100K prompt tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching: write 1.25× base input (5-min TTL) / read $0.20 (`claude-fable-5.2`, 0.025×), $0.20 (`claude-opus-5.5`, 0.05×), $0.10 (`claude-sonnet-5.5`, 0.05×), $0.01 (`claude-haiku-5.5`, 0.1×) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Batch API (Message Batches): 50% discount stacking with prompt caching — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21

## Google (Gemini)
- Gemini 4 Carbon: input $4.00 / output $20.00 per 1M tokens — https://cloud.google.com/model-garden/pricing — checked 2026-12-21
- Gemini 4 Neon: input $3.00 / output $15.00 per 1M tokens — https://cloud.google.com/model-garden/pricing — checked 2026-12-21
- Gemini 4 Hydrogen: input $1.50 / output $7.50 per 1M tokens — https://cloud.google.com/model-garden/pricing — checked 2026-12-21
- Prompt caching (implicit context caching): write standard input rate (no extra write fee modelled yet; note Google announced 1.25× TTL cache-write rollout) / read $0.20 (`carbon`), $0.15 (`neon`), $0.075 (`hydrogen`) per 1M tokens (95% discount) — https://cloud.google.com/model-garden/pricing — checked 2026-12-21
- Batch API: 50% discount on input and output tokens (24h target) — https://cloud.google.com/model-garden/pricing — checked 2026-12-21
- Note: Internal thinking/reasoning tokens bill at the output token rate.

## Mistral
- Mistral Medium 3.5: input $1.50 / output $7.50 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Mistral Large 3: input $0.50 / output $1.50 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Prompt caching: write standard input rate / read $0.15 (`medium-3.5`), $0.05 (`large-3`), $0.015 (`small-4`) per 1M tokens (10% of base input) — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Batch API: 50% discount on standard token prices — https://docs.mistral.ai/inference/pricing — checked 2026-12-21

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 per 1M tokens (peak rate) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.30 / output $1.20 per 1M tokens (peak rate) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Prompt caching (automatic context caching): write standard input rate / read $0.044 (`v4-pro`), $0.006 (`flash`) per 1M tokens (peak rate) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- Batch API: Not offered on DeepSeek's API (`batchDiscount = 0`).
- Note: DeepSeek currently exposes two active API model IDs (flagship + fast/small). Peak rates (01:00–04:00 & 06:00–10:00 UTC Mon–Fri) are modelled conservatively; off-peak rates are 50% lower.

## Together AI (Open-Weight Meta Llama)
- Llama 3.1 405B Instruct: input $3.50 / output $3.50 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-21
- Llama 3.3 70B Instruct: input $1.04 / output $1.04 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-21
- Llama 3.1 8B Instruct: input $0.18 / output $0.18 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-21
- Prompt caching & Batch API: Not applied on standard multi-tenant serverless pricing (`supportsCaching = false`, `batchDiscount = 0`).

## Historical 3-Year Dataset (2024–2026)
- `src/data/historical-pricing.ts` and downloadable `public/data/llm-pricing-history-2024-2026.csv` contain **51 real published API price snapshots** across `2024`, `2025`, and `2026` for all 6 providers (used for trend visualization on `/models`; live cost calculations always use current 2026 rates above).
- Sources include each provider's official pricing docs above plus launch/price-cut announcements (e.g., OpenAI GPT-4o / GPT-4o-mini / GPT-5, Anthropic Claude 3 / 3.5 / 4.5 / 5.5, Google Gemini 1.5 / 2.0 / 2.5 / 4, Mistral Large 2 / Small Sep 2024 cut, DeepSeek-V3 / R1 / V4, and Together AI Llama 3 / 3.1 / 3.3).

## Automated Official Registry Cross-Check
Downloaded and verified in `tests/official-dataset.test.ts` (`19/19` exact match on input/output/cache-read prices):
- **LiteLLM `model_prices_and_context_window.json`** (6.17 MB, 7,639 entries, 167 providers) — https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json — downloaded 2026-12-22
- **OpenRouter `/api/v1/models`** (973 KB, 485 live models, 68 providers, incl. `:batch` tiers) — https://openrouter.ai/api/v1/models — downloaded 2026-12-22
