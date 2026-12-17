# Build Log

Assumption: Day 1 is 2026-12-17, the day work on the repo started.

## Day 1 — 2026-12-17
**Hours worked:** _TODO_
**Shipped today:** Read the brief and wrote a build plan. Set up the repo as an npm workspaces monorepo (`frontend/` and `packages/engine/`), replaced the Vite demo with a Tailwind shell and design tokens, added the first engine function (token cost per request and per month) with Vitest tests, a shared ESLint config, Docker Compose for local Postgres, and a GitHub Actions CI workflow (lint, type-check, test, build). Then read the official pricing pages for all six providers and encoded every price in `packages/engine/src/pricing.ts` with its source URL, plus PRICING_SOURCES.md and tests on the data. Assumptions: DeepSeek publishes only two models, so it has no mid tier; DeepSeek priced at peak (full list) rates; Groq's gpt-oss/Qwen range used as the open-weight provider because no host publishes serverless Llama prices; Gemini 3.8 Flash's 2027-01-01 price increase stored and applied by date. Then tiered each current model per task type from Artificial Analysis and Arena leaderboard scores (`qualityTiers.ts`, MODEL_TIERS.md); models with no public score are never recommended.
**Learned:** A Vite SPA can't serve per-report Open Graph tags because link-preview crawlers don't run JavaScript, so share links will need a server-rendered route.
**Stuck on:** Local ports 5432–5435 were already taken by other projects' containers; moved this project's Postgres to 127.0.0.1:5440.
**Tomorrow:** Build the cost engine levers (downgrade, caching, batch, routing, committed capacity) with tests, including one proving levers aren't double-counted.
