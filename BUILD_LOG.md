# Build Log

Assumption: Day 1 is 2026-12-17, the day work on the repo started.

## Day 1 — 2026-12-17
**Hours worked:** _TODO_
**Shipped today:** Read the brief and wrote a build plan. Set up the repo as an npm workspaces monorepo (`frontend/` and `packages/engine/`), replaced the Vite demo with a Tailwind shell and design tokens, added the first engine function (token cost per request and per month) with Vitest tests, a shared ESLint config, Docker Compose for local Postgres, and a GitHub Actions CI workflow (lint, type-check, test, build).
**Learned:** A Vite SPA can't serve per-report Open Graph tags because link-preview crawlers don't run JavaScript, so share links will need a server-rendered route.
**Stuck on:** Local ports 5432–5435 were already taken by other projects' containers; moved this project's Postgres to 127.0.0.1:5440.
**Tomorrow:** Collect official pricing for six providers and write PRICING_SOURCES.md and MODEL_TIERS.md.
