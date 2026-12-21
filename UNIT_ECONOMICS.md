# Unit Economics

All figures below are explicit working assumptions for Meterline (a fictional committed-use capacity & routing gateway business).

## Value of One Converted Customer
- **Target customer LLM API spend:** `$10,000/month` (`$120,000/year`) at list price.
- **Self-serve savings captured first:** ~50% via downgrade/caching/batch/routing → `$5,000/month` remaining spend (`$60,000/year`).
- **Meterline's revenue model (committed capacity + gateway margin):**
  - Customer receives 20% off list (`$4,000/month` bill = **`$48,000/year` gross contract value**).
  - Meterline buys bulk capacity at an assumed 32% wholesale discount off list (`$3,400/month` COGS), keeping a **15% net gross margin** on billed usage: `$600/month` = **`$7,200/year` gross profit** per customer.
- **Assumed retention / lifetime:** 24 months average (high switching cost once gateway routing is integrated) → **`$14,400` lifetime gross profit (LTV)** per converted customer. *(Conservative case: 12-month retention = `$7,200` LTV.)*

## Customer Acquisition Cost (CAC) by Channel
- **Free tool hosting & LLM intake (shared across channels):** Vercel/Neon/Resend free–starter tiers (`~$25/mo`) + capped Gemini intake (`≤$5/day`, realistic `~$0.002/parse` × 1,000 parses = `$2/mo`) ≈ **`~$30/mo` infra**.
- **Warm network / Show HN / Community replies (organic):** `$0` cash spend; ~25 founder/intern hours/month. At `$50/hr` opportunity cost = `$1,250/mo` blended. If it produces 1 converted customer/mo → **~$1,280 blended CAC** (`11.3:1` LTV:CAC).
- **Newsletter sponsorships (paid test later):** `$1,500` per slot → ~600 clicks → ~240 audits → ~36 saved reports → ~4 calls → ~0.8 customers ≈ **`$1,875` cash CAC** (`7.7:1` LTV:CAC).
- **Meterline outbound / Shadow Audit links:** Near-zero incremental tool cost (`<$50/mo`), riding on existing SDR/AE time (~`$3,000` loaded CAC if attributed to sales).

## Required Funnel Conversion Rates (Profitability Math)
Assume we want **CAC ≤ `$4,800`** (maintaining a healthy **3:1 LTV:CAC** on `$14,400` LTV) using a paid newsletter channel costing `$1,500` per 100 completed reports (`$15/report`):

- `100` completed reports (`$1,500` total cost)
- **→ Save email (report captured):** `18%` = `18` leads
- **→ High-savings qualified (`>$1k/mo`):** `35%` = `6.3` qualified leads
- **→ Call booked:** `30%` of qualified = **`1.9` calls** (1.9% report → call)
- **→ Paying customer:** `25%` of calls = **`0.47` customers** (0.47% report → customer)
- **Implied CAC:** `$1,500 / 0.47 = $3,191` (**4.5:1 LTV:CAC**, ~5.3 months payback on `$600/mo` gross profit).

**Break-even floor:** At `$15/report` and `$14,400` LTV, you only need `0.10%` report → customer to break even (`$15 / 0.0010 = $15,000`), and **`0.31%` report → customer** to hit a sustainable **3:1 LTV:CAC**.

## What Must Be True to Drive $1M ARR in 18 Months
Defining ARR as Meterline's **annualized billed revenue** (`$48,000/yr` per average customer):
- **Customers needed:** `$1,000,000 / $48,000 ≈` **`21` paying customers** (or `~139` customers if counting *gross margin* as ARR—a much higher bar!).
- Working backwards on the revenue-ARR base at `0.47%` report → customer conversion:
  - `21 / 0.0047 ≈` **`4,470` completed Burnline reports** over 18 months (`~250/month`).
  - At a `40%` landing → report completion rate, that requires **`~11,200` targeted visitors** (`~620/month`).
- **Four conditions that must hold true:**
  1. **Trustworthy math:** Engineers share `/r/[id]` links publicly without fearing inflated "fake savings" jokes.
  2. **Right buyer mix:** At least ~35% of saved reports exceed `$1,000/mo` in potential savings (Seed–Series B teams, not hobbyists).
  3. **Low-friction onboarding:** Moving from a Burnline audit to Meterline's gateway takes `<1 day` (drop-in OpenAI-compatible base URL).
  4. **Pricing advantage holds:** Meterline reliably sources ≥20% discounts off list price without breaking latency or uptime SLAs.
