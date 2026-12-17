# Model Quality Tiers

The cost engine only recommends a model when its quality tier for the user's task type meets the user's quality requirement. The tiers live in [packages/engine/src/qualityTiers.ts](packages/engine/src/qualityTiers.ts); this file explains where each placement comes from.

| User's requirement | Tiers we will recommend |
|---|---|
| Must stay frontier | frontier |
| Good enough is fine | frontier, strong |
| Cheapest that works | frontier, strong, adequate |

A model with no tier for a task is **never recommended** for it.

## Sources

All checked 2026-12-17.

- **AA** — Artificial Analysis Intelligence Index v5.0.2, https://artificialanalysis.ai/leaderboards/models. Combines 9 evaluations, including Terminal-Bench 4.1, FrontierCode-AA 2.0, AutomationBench-AA, HLE-Diamond and AA-Omniscience. It is the only source we found that scores nearly every provider (closed and open-weight) on the same scale.
- **Arena Text** — Arena (formerly LMArena) text leaderboard, https://arena.ai/leaderboard/text, last updated 2026-12-15. Blind human preference votes on chat responses.
- **Arena WebDev** — Arena WebDev leaderboard, https://arena.ai/leaderboard/code/webdev, last updated 2026-12-15. Human votes on coding tasks.

## Scores used

"—" means the source does not list a score for that model.

| Model | AA Index | Arena Text | Arena WebDev |
|---|---|---|---|
| Claude Fable 5.2 | 65 | 1507 (#6) | 1817 (#3) |
| GPT-6.3 Astra | 64 | 1549 (#1) | 1949 (#1) |
| Gemini 4 Carbon | 60 | 1528 (#2) | 1758 (#7) |
| Claude Opus 5.5 | 59 | 1504 (#7) | 1818 (#2) |
| GPT-6.2 Sol | 57 | — | 1755 (#9) |
| Claude Sonnet 5.5 | 55 | — | 1771 (#5) |
| DeepSeek V4.1 Flash | 41 | 1436 | 1710 |
| Claude Haiku 5.5 | 37 | — | — |
| GPT-6 Luna | 28 | — | — |
| Mistral Large 4 | 26 | — | — |
| DeepSeek V4 Pro | 23 | 1458 | — |
| Gemini 3.5 Flash-Lite | 12 | — | — |
| Gemini 3.8 Flash | — | 1496 (#14) | — |
| Mistral Small 4 | 4 | — | — |
| gpt-oss-120b (Groq) | 4 | — | — |
| Ministral 3 (3B) | — (listed, not scored) | — | — |
| gpt-oss-20b (Groq) | — (listed, not scored) | — | — |
| Qwen3.8 27B (Groq) | — | — | — |

## Tiers by task type

### Chat, classification/extraction, summarisation, RAG/Q&A

These four share one table. They depend mostly on general instruction-following and language quality, and none of our sources has a separate leaderboard for extraction or summarisation.

| Tier | Rule | Models |
|---|---|---|
| frontier | AA ≥ 58 or Arena Text top 10 | GPT-6.3 Astra, Claude Fable 5.2, Claude Opus 5.5, Gemini 4 Carbon |
| strong | AA 35–57 or Arena Text ≥ 1450 | GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 3.8 Flash, DeepSeek V4.1 Flash, DeepSeek V4 Pro, Claude Haiku 5.5 |
| adequate | AA 10–34 | GPT-6 Luna, Mistral Large 4, Gemini 3.5 Flash-Lite |

### Code generation

| Tier | Rule | Models |
|---|---|---|
| frontier | AA ≥ 58 or Arena WebDev top 5 | GPT-6.3 Astra, Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 4 Carbon |
| strong | Arena WebDev ≥ 1700 | GPT-6.2 Sol, DeepSeek V4.1 Flash |
| adequate | AA 25–39 | Claude Haiku 5.5, GPT-6 Luna, Mistral Large 4; Gemini 3.8 Flash (judgment, see below) |

### Agentic / multi-step

The bar is higher here because errors compound across steps.

| Tier | Rule | Models |
|---|---|---|
| frontier | AA ≥ 58 | GPT-6.3 Astra, Claude Fable 5.2, Claude Opus 5.5, Gemini 4 Carbon |
| strong | AA 50–57 | GPT-6.2 Sol, Claude Sonnet 5.5 |
| adequate | AA 35–49 | DeepSeek V4.1 Flash, Claude Haiku 5.5 |

## Where we used judgment

- **The thresholds are ours.** The leaderboards give scores, not tiers. We put the cut-offs where the scores show natural gaps: 57 → 55 → 41 → 37 → 28 on AA, and a gap of about 50 points on Arena WebDev between #9 (1755) and DeepSeek (1710).
- **Gemini 3.8 Flash has no AA score.** It ranks #14 on Arena Text (1496), above both DeepSeek models, so it is *strong* for general tasks. It has no coding score, so for code we rank it only *adequate*, based on Google describing it as "our most intelligent Flash model" (https://ai.google.dev/gemini-api/docs/pricing). This is the one placement without a benchmark score behind it.
- **DeepSeek V4 Pro (AA 23) is ranked below DeepSeek V4.1 Flash (AA 41)**, even though Pro costs more. V4 Pro is the older release (0813 vs 1214). We follow the scores, not the price.
- **Unscored models are never recommended.** Mistral Small 4 and gpt-oss-120b score 4 on AA. Ministral 3 (3B) and gpt-oss-20b are listed on AA without a score, and Qwen3.8 27B isn't listed at all. These may well handle simple classification, but we have no public evidence for it, so the engine won't suggest them. They can still be selected as a user's *current* model.
- **Scores are for high-effort settings.** AA and Arena mostly test "Max" or "High" reasoning effort. At those settings a reasoning model produces more output tokens than the user's average, so a real bill can be higher than our estimate. We use the token counts the user enters and say so on the results page.
- **Coding has no SWE-bench numbers.** We tried the SWE-bench leaderboard (https://www.swebench.com/), but it renders its table with JavaScript and returned no scores, so we used Arena WebDev and AA (which includes Terminal-Bench and FrontierCode).
- **Legacy models aren't tiered**, because they are never recommended. Their tier would only matter for describing what the user has today, which we don't need for the savings math.
