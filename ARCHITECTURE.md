# Architecture

ModelWise is a React single-page app, an Express API, and a shared TypeScript package that holds the cost engine. The engine runs in both places: in the browser so results appear instantly, and on the server so a saved or shared report never trusts numbers sent by a browser.

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    UI[React app<br/>form, results, share page]
    EB[engine<br/>same code as server]
    LS[(localStorage<br/>form draft)]
  end

  subgraph Vercel
    STATIC[Static build<br/>index.html, JS, CSS]
    RW[Rewrites<br/>/r/* and /og/* to API]
  end

  subgraph Render["Render (Docker)"]
    API[Express API]
    ES[engine]
    OG[OG image<br/>satori + resvg]
  end

  DB[(Neon Postgres<br/>Report, Lead, LlmUsage)]
  OAI[OpenAI<br/>gpt-6-luna]
  MAIL[Resend]

  UI --- EB
  UI --- LS
  UI -->|POST /api/intake, /api/reports, /api/leads<br/>GET /api/reports/:id| API
  STATIC --> UI
  RW --> API
  API --- ES
  API --- OG
  API --> DB
  API -->|structured output, 8s timeout| OAI
  API -->|report email| MAIL
```

The packages in the repo map onto this directly:

| Path | What it is |
|---|---|
| `packages/engine` | Prices, quality tiers, cost engine, verdict thresholds, and the Zod schemas for a workload and a lead. No I/O, so it runs anywhere and is easy to test. |
| `frontend` | React + Vite + Tailwind. Form, results page, lead form, shared report page. |
| `backend` | Express API: intake, reports, leads, share pages and preview images. Prisma for Postgres. |

## Data flow: plain English to final report

1. **The user types a description** (at most 2,000 characters) and clicks "Fill in the form for me".
2. **`POST /api/intake`** checks the length and the per-IP rate limit (5 per 10 minutes), then **reserves the call's worst-case cost** against the daily cap in one atomic Postgres statement. If the cap would be crossed, it stops here and returns `budget`.
3. **OpenAI is called** with Structured Outputs and an 8-second timeout, no retries. The model only extracts what the text says; anything it can't find is returned as `null`.
4. **The reply is validated twice in code**: first against the intake output schema, then, after defaults are filled in, against the same `workloadLineSchema` the manual form uses. Anything that fails either check becomes an `invalid` failure, never a partial result.
5. **Missing numbers are filled by code**, not by the model, from a fixed table of typical token counts per task type. Every filled-in field is recorded as guessed. The real cost of the call is settled against the cap.
6. **The browser puts the lines into the form**, with an "AI guess" badge on every inferred field. Nothing is calculated yet; the user reviews and edits first. Editing a field removes its badge.
   - If any step failed (AI off, timeout, invalid output, nothing found, rate limit, budget), the user sees a plain message and fills in the form by hand. The form never depends on the AI.
7. **The user clicks Calculate.** The form text is parsed and validated with the shared schema, and **the engine runs in the browser**, so results appear with no network round trip.
8. **The engine, per line:**
   - prices the current setup, counting caching or batch only if the user already uses them;
   - builds every candidate plan: stay on the current model, switch to any model whose quality tier meets the requirement for this task, or route 30% of requests to a qualifying small model;
   - applies levers to each plan in a fixed order: **model choice, then caching, then batch, then Meterline's 20%**. Each lever is measured on the cost left by the step before, so the savings add up exactly and nothing is counted twice. Caching is priced on the model you would end up using, never on the one being replaced;
   - ranks plans by fully optimised cost and keeps the top three, with a one-sentence reason and the trade-off.
9. **In the background, `POST /api/reports`** sends only the workload lines. The server **recomputes the report itself** and stores lines and result in Postgres under a random 12-character id. If this fails, the results on screen are still correct; only saving and sharing need it.
10. **Lead capture (optional, after results).** `POST /api/leads` validates the email, checks the report exists, saves the lead, then sends one email through Resend with a link to `/r/<id>`. The lead is saved before the email is sent, so a failed email never loses it.
11. **Sharing.** `/r/<id>` is forwarded by Vercel to the API, which returns the app's own `index.html` with that report's title, description and Open Graph/Twitter tags. Link-preview bots don't run JavaScript, so this is the only way previews can show the real numbers. `/og/<id>.png` renders the preview image. The shared page loads the report from `GET /api/reports/:id`, which returns lines and results only. Contact details live in a separate table and are never read by these routes.

## Why this stack

- **React with Vite, not Next.js.** The app is two client-side pages and the brief needs only one server-rendered thing: meta tags for share links. A small Express route does that without moving the whole app to server rendering. Vite keeps the build simple and fast, and the first page load is about 106 kB gzipped because the chart library is only downloaded once there are results.
- **A shared TypeScript engine package.** The same code calculates in the browser (instant, works if the API is asleep) and on the server (trustworthy saved reports). TypeScript and Zod give one schema for the form, the API and the LLM output.
- **Express on Render, in Docker.** A long-running Node server suits Postgres connections, image rendering with a native library (resvg) and an in-memory image cache better than short-lived serverless functions. Docker makes the deploy match local runs.
- **Postgres (Neon) with Prisma.** Reports, leads and the spend cap all need a real database; the spend cap specifically needs an atomic conditional update, which Postgres does in one statement. Prisma gives typed queries and migrations that run on every deploy.
- **OpenAI `gpt-6-luna` with Structured Outputs.** Extraction from a paragraph is an easy task, so the cheapest current model is enough (it is rated adequate for extraction in [MODEL_TIERS.md](MODEL_TIERS.md)), and Structured Outputs constrains the reply to our schema before we validate it again.
- **Resend** for email: a small SDK, a free tier of 100 emails a day, and idempotency keys so a double-click can't send two emails.
- **Tailwind** for styling with a small set of design tokens; the lever chart is plain HTML bars. It started as Recharts, but Lighthouse on mobile showed Recharts cost about 1.1 s of blocking time and 30 performance points on the shared report page, for four bars.

## Keeping LLM cost and latency bounded

| Bound | How |
|---|---|
| Input size | 2,000 characters, checked by the API before anything else. The request body limit is 50 kB. |
| Output size | `max_output_tokens` 1,500. |
| Worst case per call | About $0.001 on `gpt-6-luna` (prompt plus 2,000 characters plus 1,500 output tokens). |
| Calls per visitor | 5 per IP per 10 minutes. |
| **Daily spend** | `LLM_DAILY_CAP_USD`, default $4, rejected at startup if set above $5. Before each call, its worst-case cost is reserved with one SQL statement: `INSERT … ON CONFLICT DO UPDATE … WHERE spent + cost <= cap`. Concurrent requests can't both slip under the cap, because the database applies them one at a time. After the call, the reservation is settled to the real cost from the usage the API reports. If the call fails, the whole reservation stays counted, since we can't know what it cost. |
| When the cap is hit | `/api/intake` returns `budget`, the browser says "The AI helper has reached today's usage limit. The form below works the same way." and the manual form works as normal. The cap resets at midnight UTC. |
| Latency | 8-second timeout, no retries. A slow model never blocks the user for long; they get the manual form instead. |
| Model choice | The intake model can only be set to one the engine has a price for, so the cap always knows the cost of a call. |
| No key | Without `OPENAI_API_KEY` the intake is switched off and never calls out. |

The cost engine itself never calls an LLM.

## Other abuse protection

- Per-IP rate limits: report saves 30, leads 5, intake 5, share pages and images 600, each per 10 minutes. The share limit is generous because those requests arrive through Vercel's proxy, so many visitors can share one IP.
- A hidden honeypot field on the lead form: submissions that fill it get a fake success and are not stored.
- CORS allows only the frontend's origin. Helmet sets security headers on the API (relaxed only on share pages, which are the app itself).
- Report ids are 72 random bits, so reports can't be listed or guessed.

## Handling 10,000 reports a day

10,000 reports a day is about one every 9 seconds on average, so the database and API are nowhere near their limits. The things that would break first:

1. **Rate limits live in memory.** With more than one API instance each would count separately. Move the counters to Redis (or Postgres).
2. **The LLM cap.** If a third of reports used the intake, that is about 3,300 calls and roughly $3 a day at worst-case cost ($0.00092 each), close to the $4 cap. Either raise the cap with a budget behind it, or add a per-IP daily quota so a few heavy users can't use it all up.
3. **Share pages and preview images.** A popular report can be viewed thousands of times. Render each image once when the report is saved, store it in object storage (S3 or R2) and serve it from a CDN; let Vercel's edge cache the share HTML.
4. **The free Render instance sleeps.** Move to an always-on instance with at least two replicas behind a health check.
5. **Database connections.** Use Neon's pooled connection string for the app and keep the direct one only for migrations.
6. **Email.** Send through a queue with retries instead of inside the request, and watch Resend's daily limit.
7. **Data growth.** About 3.6 million reports a year. Add an index on `createdAt` and a retention policy for reports with no lead attached.
8. **Observability.** Structured logs and alerts on intake failure rate, cap usage and email failures, because at this scale silent failures cost leads.
