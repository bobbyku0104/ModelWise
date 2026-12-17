# Pricing Sources

Every price used by the cost engine ([packages/engine/src/pricing.ts](packages/engine/src/pricing.ts)), with the official page it came from. All prices are USD per 1M tokens, standard (non-priority, non-regional) tier.

## OpenAI
- GPT-6.3 Astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-6.2 Sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-5.4 (legacy): input $2.50 / output $15.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-5.4 mini (legacy): input $0.75 / output $4.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-4.1 (legacy): input $2.00 / output $8.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-4.1 mini (legacy): input $0.40 / output $1.60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-4o (legacy): input $2.50 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-4o mini (legacy): input $0.15 / output $0.60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (GPT-5.6 and later, 30-minute default TTL): write 1.25× input / read — Astra $0.40, Sol $0.10, Luna $0.01 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-17
- Prompt caching (earlier models, no write charge): read — GPT-5.4 $0.25, GPT-5.4 mini $0.075, GPT-4.1 $0.50, GPT-4.1 mini $0.10, GPT-4o $1.25, GPT-4o mini $0.075 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-17
- Batch API: 50% off input and output for all models above. Cached-input batch rates are listed for GPT-5.4 and GPT-6.x, but not for GPT-4o / GPT-4.1, so the engine does not stack caching with batch on those — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

## Anthropic
- Claude Fable 5.2: input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Opus 5.5: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Haiku 5.5 (prompts ≤ 100k tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Sonnet 4.6 (legacy): input $3.00 / output $15.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Haiku 4.5 (legacy): input $1.00 / output $5.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Prompt caching (5-minute writes): write $10.00 / read $0.20 (Fable 5.2), write $5.00 / read $0.20 (Opus 5.5), write $2.50 / read $0.10 (Sonnet 5.5), write $0.125 / read $0.01 (Haiku 5.5), write $3.75 / read $0.30 (Sonnet 4.6), write $1.25 / read $0.10 (Haiku 4.5) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Batch API: 50% off input and output; stacks with caching multipliers — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17

## Google (Gemini)
- Gemini 4 Carbon: input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Gemini 3.8 Flash: input $0.75 / output $3.75 per 1M tokens through 2026-12-31, then input $1.50 / output $7.50 from 2027-01-01 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching: read $0.20 (4 Carbon, implicit only), $0.075 → $0.15 from 2027-01-01 (3.8 Flash), $0.03 (3.5 Flash-Lite) per 1M tokens; writes billed as normal input — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch mode: 50% off input, output and caching — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

## Mistral
- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Ministral 3 (3B): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Prompt caching: read $0.07 per 1M tokens (Large 4 only; no cached price listed for Small 4 or Ministral 3) — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch API: 50% off — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-17

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 (cache miss) / output $3.96 per 1M tokens, peak rate — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.30 (cache miss) / output $1.20 per 1M tokens, peak rate — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Prompt caching (automatic): read $0.044 (V4 Pro), $0.006 (Flash) per 1M tokens, peak rate; no write charge — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Batch API: not offered.

## Groq (open-weight models)
- gpt-oss-120b: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
- Qwen3.8 27B: input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
- gpt-oss-20b: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-17
- Prompt caching: 50% off cached input, no write charge, gpt-oss models only — https://console.groq.com/docs/prompt-caching — checked 2026-12-17
- Batch API: 50% off for gpt-oss-120b and gpt-oss-20b (Qwen3.8 27B not listed); "does not stack with prompt caching discounts" — https://console.groq.com/docs/batch — checked 2026-12-17

## Assumptions and judgment calls

- **DeepSeek has two models, not three.** Its pricing page lists only `deepseek-v4-pro` and `deepseek-flash`, so there is no mid tier. We use the **peak** price (full list). Off-peak is half price but only applies outside 01:00–04:00 and 06:00–10:00 UTC on weekdays; using peak keeps DeepSeek recommendations conservative (we never promise savings that depend on when traffic runs). The trade-off: for a user already on DeepSeek whose traffic is mostly off-peak, their current bill is overstated, so the report will say so.
- **Open-weight provider is Groq, not Llama.** Neither Groq (Llama 3.x listed as "Contact sales") nor Together AI (Llama listed only for fine-tuning) publishes serverless Llama inference prices as of 2026-12-17. Groq publishes a full range of open-weight models (gpt-oss-120b, Qwen3.8 27B, gpt-oss-20b), so we use those.
- **Long-context rates are not modelled.** Claude Haiku 5.5 charges more for prompts over 100k tokens, and OpenAI GPT-5.4 / GPT-6.x for prompts over 272k. The engine records these limits and will not recommend a model for a workload whose average prompt exceeds them.
- **Gemini cache storage is not modelled.** Explicit context caching charges per token-hour of storage (e.g. $0.50 per 1M tokens per hour on 3.8 Flash). For a typical 2k-token system prompt that is about $0.72/month — negligible next to request costs — so we leave it out and say so.
- **Mistral pricing conflict.** The FAQ on https://mistral.ai/pricing gives Mistral Large as $0.5 / $1.5 as an example, while the docs pricing table lists Mistral Large 4 at $0.7 / $2.1. We use the docs table because it names the exact model version.
- **Mistral batch + caching.** The docs don't say whether batch and cache discounts combine, so the engine assumes they don't (the conservative choice).
- **Scheduled price changes.** Gemini 3.8 Flash's published 2027-01-01 price is stored alongside the current one; the engine uses whichever applies on the day the report is generated.
- **Legacy models** (GPT-4o, GPT-4.1, GPT-5.4, Claude Sonnet 4.6, Haiku 4.5, and minis) can be chosen as a user's *current* model but are never recommended.
