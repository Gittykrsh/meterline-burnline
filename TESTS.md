# Automated Tests

Run all tests locally or in CI with:

```bash
npm run test
```

## Test Inventory (51 automated tests)

### `tests/cost-engine.test.ts` (7 tests)
1. **Baseline list-price calculation:** Verifies exact monthly spend computation from published per-1M token input/output rates (`gpt-6.3-astra`: 100K reqs × 1,000 in / 500 out = `$2,800.00`).
2. **Zero double-counting & exact lever additivity:** Proves all 5 levers are non-negative, their sum telescopes exactly to `currentMonthlyCost - meterlineMonthlyCost`, caching is evaluated on the *recommended* model rather than the replaced flagship, and Meterline's committed discount is exactly 20% of post-routing spend.
3. **`must_stay_frontier` constraint enforcement:** Verifies that frontier-locked workloads only recommend Tier `3` models and skip smart routing down to Tier `1`.
4. **Minimum prompt-cache token threshold:** Confirms caching yields `$0` when repeated prefix tokens fall below the provider's minimum (`1,024` tokens on OpenAI).
5. **No-batch / no-cache provider handling:** Verifies models without caching or a 24h batch API (`together` serverless Llama, `deepseek` batch) never fabricate unsupported discounts.
6. **Headline savings tier classification:** Verifies `>$1,000/mo` triggers the `"high"` tier (Meterline call CTA) and `<$50/mo` triggers the `"low"` tier (honest "already efficient" banner).
7. **Top 3 model comparison invariant:** Confirms every workload line returns 3 comparison options including the active recommended pick.

### `tests/intake-validation.test.ts` (5 tests)
1. **Valid JSON + code-fence stripping:** Confirms valid structured LLM output (even wrapped in ```` ```json ```` fences) parses cleanly with `inferredFields` preserved.
2. **Malformed JSON fallback:** Confirms broken JSON returns `{ ok: false }` with a clear fallback message pointing users to the manual form.
3. **Unknown model & provider mismatch rejection:** Confirms hallucinated IDs (`gpt-99-ultra`) and mismatched pairs (`anthropic` + `gpt-6.3-astra`) fail Zod `superRefine`.
4. **Input length validation:** Confirms descriptions `<10` chars or `>2,000` chars are rejected server-side before hitting Gemini.
5. **Conservative per-call cost estimation:** Verifies `estimateGeminiCallCostUsd()` produces positive, realistic upper-bound estimates well below the `$5/day` safety cap.

### `tests/csv-import.test.ts` (4 tests — Bonus CSV usage import)
1. **Generic Burnline CSV parsing:** Parses the downloadable sample CSV template with exact model IDs and task types.
2. **OpenAI usage export aggregation:** Aggregates multi-row `snapshot_id` / `n_requests` / `n_context_tokens_total` / `n_generated_tokens_total` exports by model and flags mapped legacy IDs as `inferredFields`.
3. **Anthropic usage export + cache share detection:** Detects Anthropic format, maps legacy Sonnet IDs, and computes `repeatedPrefixShare` from `cache_read_input_tokens`.
4. **Malformed CSV rejection:** Confirms missing rows or unrecognized columns fail gracefully with actionable error messages.

### `tests/guard.test.ts` (4 tests — Abuse protection & PII stripping)
1. **Per-IP rate limit enforcement:** Verifies fixed-window limits block excess requests per IP while keeping separate IPs isolated.
2. **Hard daily LLM spend cap:** Confirms `reserveDailyLlmBudget()` rejects calls that would push daily spend past `$5.00`.
3. **Post-call budget reconciliation:** Confirms unused reserved budget (and failed/timed-out calls) are refunded accurately.
4. **Public report PII stripping:** Verifies `getPublicReportById()` never exposes `email` or `company` fields from stored reports.

### `tests/security.test.ts` (12 tests — Security hardening)
1. **HTML escaping:** Ensures special characters are escaped before rendering inside transactional email HTML.
2. **Safe URL protocol validation:** Blocks `javascript:` and `data:` URLs in email links.
3. **Spoofed Origin header protection:** Confirms `resolveSafeSiteUrl()` ignores untrusted external `Origin` headers when building emailed share links.
4. **Bounded JSON body limit:** Verifies oversized requests return HTTP `413` even when `Content-Length` is omitted.
5. **Header-based Gemini auth:** Asserts `GEMINI_API_KEY` is passed via `x-goog-api-key`, never as a `?key=` URL query parameter.
6. **Email rate-limit hashing:** Confirms `hashIdentifier()` normalizes case/whitespace into a fixed 8-char hex digest without leaking raw email addresses.
7. **Middleware CSRF & Content-Type guards:** Asserts `src/middleware.ts` enforces `application/json`, same-origin checks on mutating API calls, and COOP headers.
8. **Zero-secret health endpoint:** Confirms `/api/health` exposes only boolean config flags.
9. **HMAC-SHA256 delete tokens:** Confirms signed self-serve deletion tokens require a strong secret (`≥16` chars), verify in constant time, and reject email/ID/signature tampering.
10. **Trusted edge IP sanitization:** Prefers `x-vercel-forwarded-for` / `cf-connecting-ip` and rejects malformed header strings.
11. **96-bit report IDs & read rate limiting:** Asserts `randomBytes(12)` ID generation, `GET /api/reports/[id]` rate limiting (`60/min`), and `DELETE` route presence.
12. **Strict CSP directives:** Verifies `default-src`, `connect-src`, `form-action`, `object-src`, `base-uri`, and `frame-ancestors` in `next.config.ts`.

### `tests/historical-pricing.test.ts` (3 tests — 2024–2026 historical dataset)
1. **Complete 3-year coverage:** Verifies every provider (all 6) has published snapshots across `2024`, `2025`, and `2026`.
2. **Schema & source integrity:** Checks positive prices, exact 3:1 blended price math, ISO effective dates, and `https://` source URLs on all 51 rows.
3. **CSV parity:** Confirms `public/data/llm-pricing-history-2024-2026.csv` matches the TypeScript dataset row-for-row.

### `tests/official-dataset.test.ts` (5 tests — 7.15 MB official dataset cross-check & stress test)
1. **Scale & provider integrity:** Confirms LiteLLM (`7,639` entries, `167` providers) and OpenRouter (`485` live models, `68` providers) loaded cleanly.
2. **19/19 rate-card cross-check:** Programmatically matches every curated Burnline model's input, output, and cache-read price against official LiteLLM / OpenRouter registries.
3. **4,469-model cost-engine stress test:** Runs cost, caching, and batch calculations across every priced chat model in LiteLLM asserting zero `NaN`/`Infinity`/negative savings and strict monotonicity in `<2s`.
4. **485-row OpenRouter CSV stress test:** Feeds all 485 live OpenRouter model IDs through `parseUsageCsv()` cleanly.
5. **Real `:batch` discount verification:** Confirms OpenRouter `:batch` variants apply an exact 50% discount on real models.

### `tests/wildchat-benchmark.test.ts` (3 tests — 3.13 GB WildChat-1M benchmark)
1. **Multi-GB provenance & shard coverage:** Confirms `14` Parquet shards (`3.13 GB`), `837,987` raw rows → `819,860` clean conversations (`98%` kept), and `1,925,202` reconstructed API turns.
2. **Percentile monotonicity & cache-share bounds:** Verifies `p25 ≤ p50 ≤ p75 ≤ p90 ≤ p95 ≤ p99` across input/output/turn distributions and valid repeated-prefix share (`82.5%`).
3. **3.03B-token cost-engine scale test:** Runs `calculateLineCost()` across the full empirical WildChat-1M volume cleanly with zero numerical overflow.

### `tests/advanced-options.test.ts` (5 tests — Advanced assumptions & export safety)
1. **Cache-hit rate sensitivity:** Confirms caching savings drop monotonically when `cacheHitRate` drops from 95% to 60%.
2. **DeepSeek off-peak toggle:** Asserts exact 50% baseline cost reduction on DeepSeek models when `deepseekOffPeak` is enabled.
3. **Routing disable switch:** Verifies `routingMultiplier: 0` cleanly zeroes routing savings and updates rationale.
4. **CSV export & formula-injection defense:** Verifies `csvEscape()` neutralizes leading `=`, `+`, `-`, `@` (CWE-1236) and exports exact rows.
5. **Markdown Slack/PR summary:** Confirms exported summary includes table rows, WildChat preset, and custom assumptions.

### `tests/booking.test.ts` (3 tests — 15-min review booking validation)
1. **Valid booking with linked reportId:** Accepts valid slot, email, spend band, notes, and safe `reportId`.
2. **Invalid email & reportId rejection:** Blocks malformed email addresses and path-traversal `reportId` strings.
3. **Max note length enforcement:** Rejects notes exceeding `1,000` chars.
