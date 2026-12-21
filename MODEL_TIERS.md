# Model Quality Tiers

Burnline maps every model to a **1–3 quality tier per task type** (`3 = Frontier`, `2 = Strong Mid`, `1 = Efficient / Small`). When a user selects:
- **"Must stay frontier"** → only Tier `3` models are eligible (and smart routing down to Tier `1` is disabled).
- **"Good enough is fine"** → Tier `2` and `3` models are eligible.
- **"Cheapest that works"** → Tier `1`, `2`, and `3` models are eligible.

## Primary Public Benchmarks & References
- **LMArena (Chatbot Arena Elo)**: https://lmarena.ai/leaderboard (human preference for chat & general quality)
- **LiveBench 2.0**: https://livebench.ai/ (contamination-free reasoning, coding, browser/agentic, data analysis)
- **Artificial Analysis Intelligence Index**: https://artificialanalysis.ai/ (composite intelligence, speed, context & pricing)
- **Provider documentation**:
  - OpenAI: https://developers.openai.com/api/docs/models
  - Anthropic: https://docs.anthropic.com/en/docs/about-claude/models/overview
  - Google Gemini: https://ai.google.dev/gemini-api/docs/models
  - Mistral: https://docs.mistral.ai/getting-started/models/
  - DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
  - Meta Llama / Together AI: https://docs.together.ai/docs/serverless-models

## Tier Matrix by Task Type

| Model | Chat | Classification | Summarisation | Code | RAG / Q&A | Agentic |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **GPT-6.3 Astra** | 3 | 3 | 3 | 3 | 3 | 3 |
| **GPT-6.2 Sol** | 3 | 3 | 3 | 3 | 2 | 2 |
| **GPT-6.1 Terra** | 2 | 3 | 2 | 2 | 2 | 2 |
| **GPT-6 Luna** | 1 | 2 | 2 | 1 | 1 | 1 |
| **Claude Fable 5.2** | 3 | 3 | 3 | 3 | 3 | 3 |
| **Claude Opus 5.5** | 3 | 3 | 3 | 3 | 3 | 3 |
| **Claude Sonnet 5.5** | 3 | 3 | 3 | 2 | 2 | 2 |
| **Claude Haiku 5.5** | 1 | 2 | 2 | 1 | 1 | 1 |
| **Gemini 4 Carbon** | 3 | 3 | 3 | 3 | 3 | 3 |
| **Gemini 4 Neon** | 3 | 3 | 3 | 3 | 3 | 2 |
| **Gemini 4 Hydrogen** | 2 | 3 | 2 | 2 | 2 | 2 |
| **Mistral Medium 3.5** | 2 | 3 | 2 | 2 | 2 | 2 |
| **Mistral Large 3** | 2 | 2 | 2 | 2 | 2 | 1 |
| **Mistral Small 4** | 1 | 2 | 2 | 1 | 1 | 1 |
| **DeepSeek V4 Pro** | 2 | 3 | 3 | 2 | 2 | 2 |
| **DeepSeek V4.1 Flash** | 2 | 2 | 2 | 1 | 2 | 1 |
| **Llama 3.1 405B** | 2 | 2 | 2 | 2 | 2 | 1 |
| **Llama 3.3 70B** | 2 | 2 | 2 | 1 | 2 | 1 |
| **Llama 3.1 8B** | 1 | 1 | 1 | 1 | 1 | 1 |

## Where Judgment Was Used
1. **Task-relative promotion for small models (`classification` & `summarisation`):** `GPT-6 Luna`, `Claude Haiku 5.5`, and `Mistral Small 4` are placed at Tier `2` for structured tagging and short summarisation even though they are Tier `1` on chat, code, and agentic tasks. In production, structured extraction with JSON schemas saturates well below frontier models, whereas open-ended code and multi-step tool use still degrade sharply.
2. **Conservative Tier `2` cap on older/smaller open-weights & DeepSeek peak pricing:** `Llama 3.1 405B` and `Llama 3.3 70B` sit at Tier `2` for chat/RAG because while strong in general benchmarks, they trail late-2026 frontier models (`GPT-6.3 Astra`, `Claude Fable 5.2`, `Gemini 4 Carbon/Neon`) on LiveBench 2.0 long-horizon agentic suites.
3. **Splitting `agentic` strictly:** Only full flagship reasoning models (`GPT-6.3 Astra`, `Claude Fable 5.2`, `Claude Opus 5.5`, `Gemini 4 Carbon`) receive Tier `3` on `agentic` because multi-step tool-calling errors compound across turns.
4. **Mid-tier flagship parity (`Claude Opus 5.5` vs `Fable 5.2`):** Both remain Tier `3` on all tasks based on LMArena and LiveBench 2.0 clustering, allowing the cost engine to recommend `Opus 5.5` (50% cheaper) to teams that specify `"must stay frontier"`.
5. **Re-benchmark reminder:** Model rankings shift quarterly. These tiers should be re-audited whenever a major model generation ships (see `METRICS.md` and `ARCHITECTURE.md` for how pricing/tier updates trigger saved report alerts).
