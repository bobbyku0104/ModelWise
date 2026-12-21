# ModelWise — LLM Cost Optimizer

ModelWise tells an engineer or founder what their LLM API bill should cost. Describe your workload in a form or in plain English, and it shows what you spend today, which cheaper models meet your quality bar for each task, which pricing levers (prompt caching, batch, routing) you are missing, and how much that saves per month and per year. It is free, needs no login, and every price and quality rating traces to a public source.

**Live app:** https://model-wise.vercel.app · example shared report: https://model-wise.vercel.app/r/zN0N1hiouxpZ
**Demo video:** _TODO: link_

The API runs on Render's free plan, which sleeps when idle: the first request after a quiet spell can take about a minute.

## Screenshots

Taken from the live app.

| Results: headline numbers, verdict and lever chart | Per-line recommendation with the top three options |
|---|---|
| ![Results page on desktop](docs/screenshots/2-results-desktop.png) | ![Line-by-line breakdown](docs/screenshots/3-line-breakdown.png) |

| Workload form | Shared report on a phone | Generated link-preview image |
|---|---|---|
| ![Workload form with the example loaded](docs/screenshots/1-workload-form.png) | ![Shared report on mobile](docs/screenshots/4-shared-report-mobile.png) | ![Open Graph image for a shared report](docs/screenshots/5-link-preview.png) |

## What it does

1. **Workload input.** One or more workload lines: model (26 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq), requests per month, input and output tokens, task type, quality requirement, repeated-prefix share and batchable share. The form survives a page reload.
2. **Plain-English intake.** "We run a support bot on GPT-4o, about 40k chats a month…" fills in the form. The model only extracts; code fills gaps and marks every guessed field for review. If the AI is off, slow or wrong, the form still works.
3. **Deterministic cost engine.** Downgrade, routing, prompt caching, batch pricing and Meterline's committed-use discount, applied in a fixed order so no saving is counted twice.
4. **Results.** Headline numbers, a chart of where the savings come from, a line-by-line breakdown with the top three options and their trade-offs, and an honest "already efficient" verdict when there is little to save.
5. **Lead capture.** Email the report to yourself, opt in to a call (savings over $1,000/month) or to price-drop alerts (under $50/month). Stored in Postgres, sent with Resend.
6. **Shareable link.** `/r/<id>` shows the report without any contact details, with a generated preview image and Open Graph/Twitter tags.

## Quick start

Requirements: Node 22+, npm, and Docker (for the local database).

```bash
git clone https://github.com/bobbyku0104/ModelWise.git
cd ModelWise
npm ci

npm run db:up                          # Postgres 16 on 127.0.0.1:5440
cp backend/.env.example backend/.env   # works as-is for local development
npm run db:deploy -w backend           # create the tables

npm run dev:api                        # API on http://localhost:4000
npm run dev                            # app on http://localhost:5173
```

Checks, as CI runs them:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

See [TESTS.md](TESTS.md) for what the 83 tests cover.

### Environment variables

**Backend** (`backend/.env`, or the Render dashboard):

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string. On Neon use the direct (not `-pooler`) URL so migrations work. |
| `FRONTEND_ORIGIN` | yes | Allowed browser origin(s) for CORS, comma-separated. |
| `PUBLIC_APP_URL` | yes in production | Public frontend URL, used for report links in emails and share tags. |
| `PORT` | no | Defaults to 4000. Render sets it. |
| `OPENAI_API_KEY` | no | Turns on plain-English intake. Without it the intake is off and the form still works. |
| `OPENAI_INTAKE_MODEL` | no | Defaults to `gpt-6-luna`. Must be a model the engine has a price for. |
| `LLM_DAILY_CAP_USD` | no | Hard daily LLM spend cap. Defaults to 4; values above 5 are rejected. |
| `RESEND_API_KEY` | no | Turns on report emails. Without it leads are still saved. |
| `EMAIL_FROM` | no | Sender. `onboarding@resend.dev` only delivers to your own address; use a verified domain in production. |

**Frontend** (`frontend/.env.local`, or the Vercel dashboard):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base URL. Defaults to `http://localhost:4000`. |

No secret is ever sent to the browser: the frontend only knows the API's URL.

### Deploy

- **Database:** create a Neon project and copy its direct connection string.
- **API:** on Render, New → Blueprint → this repo. [render.yaml](render.yaml) builds [backend/Dockerfile](backend/Dockerfile), which applies migrations on start. Fill in the variables above.
- **Frontend:** on Vercel, import the repo with root directory `frontend` and set `VITE_API_URL` to the Render URL. [frontend/vercel.json](frontend/vercel.json) installs from the repo root (the engine is a workspace package) and forwards `/r/*` and `/og/*` to the API, so share links keep the app's domain. It assumes Render's default URL, `https://modelwise-api.onrender.com`; change both rewrites if your service URL differs.
- **Last step:** set `FRONTEND_ORIGIN` and `PUBLIC_APP_URL` on Render to the Vercel URL.

## Decisions

1. **The cost engine runs in the browser *and* on the server.** One TypeScript package is imported by both. Results appear instantly with no network call and still work if the free API instance is asleep, while saved and shared reports are recomputed on the server so a share link can never show numbers someone edited in their browser. The cost is that the engine has to stay free of I/O, and the bundle carries the price table (small).

2. **Levers are applied in a fixed order, each on what is left.** Model choice first, then caching, then batch, then Meterline's 20%. Every lever's saving is the drop from the previous step's cost, so the parts add up to exactly the total (a test proves it), and caching is priced on the model you would switch to, not the one you are leaving. Plans are then ranked by fully optimised cost, because a model that is cheaper per token can be more expensive once the other model's caching is counted. The trade-off: the per-lever split depends on the order, so the chart is "what each step added", not "what each lever would save alone".

3. **Only benchmark-backed models are recommended.** A model is offered only if a public leaderboard places it in a quality tier for that task ([MODEL_TIERS.md](MODEL_TIERS.md)). Older or unscored models can be entered as "today" but are never recommended. This removes some cheap options a user might be happy with, but every recommendation can be defended with a link, which matters more for a tool whose output people forward to their boss.

4. **The LLM extracts; code guesses.** The intake model returns `null` for anything the text doesn't state, and missing token counts come from a fixed table of typical values per task type, each marked "AI guess" in the form. Letting the model invent numbers would be quicker to build but would make two runs of the same sentence disagree, and the user couldn't tell a stated number from an invented one.

5. **The daily LLM cap reserves before it spends.** Each intake call reserves its worst-case cost in one atomic Postgres statement and settles to the real cost afterwards. Recording cost after the call would let a burst of simultaneous requests all pass the check and overshoot the cap. The cost is that a failed call keeps its full reservation, so the cap is slightly conservative.

6. **Fixed assumptions instead of more questions.** Routing assumes 30% of requests are easy enough for a small model, and caching assumes a 90% hit rate on the repeated prefix (none below 1,024 tokens or under 8,640 requests a month). Asking for these would be more precise, but a visitor arriving cold from a link won't know them; the assumptions are shown on the results page instead.

## Documentation

| File | Contents |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, stack, LLM cost bounds, scaling |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price, with its official URL and check date |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality tiers per task type and their sources |
| [PROMPTS.md](PROMPTS.md) | The intake prompt, schema and what didn't work |
| [TESTS.md](TESTS.md) | Every automated test and how to run it |
| [BUILD_LOG.md](BUILD_LOG.md) | Daily log |
| [RETRO.md](RETRO.md) | Retrospective |
| [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), [METRICS.md](METRICS.md), [LANDING_COPY.md](LANDING_COPY.md), [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Product and go-to-market |

Meterline is a fictional company created for this assignment.
