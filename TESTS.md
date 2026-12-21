# Tests

83 automated tests in 13 files, all run with [Vitest](https://vitest.dev). CI runs them on every push to `main` ([.github/workflows/ci.yml](.github/workflows/ci.yml)), after lint and type-check.

## How to run

```bash
npm ci
npm test                       # every workspace
npm test -w @modelwise/engine  # cost engine only
npm test -w backend            # API, intake validation, share pages
npm test -w frontend           # form parsing
```

No database, API key or network is needed: the backend tests use in-memory stores and a fake LLM extractor.

## Cost engine — `packages/engine` (46 tests)

### `src/optimizer.test.ts` (11)
The core of the engine: plans, lever order and totals.
- Downgrades only within the quality tiers the requirement allows.
- **Never double-counts: lever savings add up exactly to the total saving.** Each lever is measured on the cost left by the previous one, so downgrade + routing + caching + batch must equal current − optimised, to the cent.
- Counts caching on the new model, not on the model being replaced.
- Routes easy requests when no cheaper model meets a frontier requirement.
- Does not count a lever the user already uses (caching, batch) as a saving.
- Reports zero savings honestly when the setup is already efficient.
- Skips models whose standard pricing does not cover the prompt size.
- Prefers the higher-quality model when two options cost the same.
- Returns up to three options with exactly one recommended.
- Totals every line and applies the 20% Meterline discount to the optimised spend.
- Throws on an unknown model id.

### `src/levers.test.ts` (7)
How one model is priced with caching and batch.
- Prices input and output at list rates with no levers.
- Bills the cached prefix at a blend of cache-read and cache-write prices.
- Gives no caching benefit for short prefixes or low traffic.
- Stacks batch on top of caching when the provider allows it.
- Takes the better of batch or caching when they do not stack.
- Only discounts the share of requests that can wait.
- Uses the price in effect on the report date (scheduled price changes).

### `src/pricing.test.ts` (7)
The price table itself.
- Model ids are unique.
- Every model cites an https source and a check date.
- Price relationships are sane (cache reads cheaper than input, batch discount between 0 and 1, and so on).
- All six providers have a current flagship and smallest model.
- `pricesOn` uses the current price before a published change, switches on the effective date, and returns list prices for models without a change.

### `src/qualityTiers.test.ts` (7)
- Only tiers current models that exist in the pricing data.
- Has at least one frontier model for every task type.
- Returns no tier for a model with no supporting score.
- `meetsRequirement`: frontier accepts only frontier; good-enough adds strong; cheapest adds adequate; an unrated model is never accepted.

### `src/workload.test.ts` (5)
The shared Zod schema used by the form, the API and the intake.
- Accepts a complete, valid line.
- Rejects a model not in the pricing data, shares outside 0–1, unknown task types, and fractional or zero request counts.
- A workload needs between 1 and 10 lines.

### `src/tokenCost.test.ts` (3)
- Prices input and output tokens separately per million; zero for an empty request; multiplies by monthly volume.

### `src/verdict.test.ts` (3)
- Under $50/month is "efficient" rather than an invented win; $50–$1,000 is ordinary savings; over $1,000 triggers the Meterline offer.

### `src/lead.test.ts` (3)
- Accepts an email with blank optional details; rejects an invalid email, a malformed report id, or an unknown spend band.

## LLM output validation — `backend/src/intake` (10 tests)

### `intakeService.test.ts` (8)
The model's reply is never trusted. These tests feed the intake service fake model outputs.
- Turns valid model output into workload lines and marks guessed fields.
- **Falls back when the model output does not match the schema.**
- **Falls back when values break the workload rules**, for example a share above 100%.
- Reports an empty result when the text describes no workload.
- Reports a timeout separately from other errors (so the user sees the right message).
- Is disabled without an API key and never calls the model.
- Refuses calls once the daily spend cap would be crossed.
- `worstCaseCost` stays far below the daily cap for the longest allowed description.

### `spendGuard.test.ts` (2)
- Allows reservations up to the cap and refuses the one that would cross it.
- Frees headroom when the real cost settles below the reservation.

The Postgres version of the spend guard uses a single atomic SQL statement. It was checked by hand against the local database (20 concurrent reservations with room for 2 got exactly 2), not in CI, because CI has no database.

## API — `backend/src` (20 tests)

### `app.test.ts` (14)
HTTP tests with supertest against the real Express app and in-memory stores.
- Reports: saves a valid workload; rejects one that fails the schema; ignores totals sent by the client and recomputes them; rate-limits saves per IP; rejects bodies over 50 kB; returns a saved report; 404 for unknown or malformed ids.
- Intake: rejects descriptions over the length limit before calling the model; returns a graceful fallback when the AI is off.
- Leads: saves the lead and emails a report link; keeps the lead when the email provider fails; silently drops honeypot submissions; rejects an invalid email or unknown report; never puts contact details in the public report.

### `share/share.test.ts` (6)
- Serves the app with report-specific Open Graph and Twitter tags, and no email or company.
- 404 with generic tags for an unknown report.
- Sends no CSP, opener-policy or agent-cluster headers, so the share page behaves like the rest of the app.
- Still serves the tags when the app HTML cannot be fetched.
- Serves a preview image only for a saved report.
- Renders a real 1200×630 PNG.

## Frontend — `frontend/src/lib` (7 tests)

### `draft.test.ts` (7)
The form keeps what the user typed as text and converts it on submit.
- `parseAmount` reads plain numbers, separators and k/m suffixes; returns NaN for empty or unreadable input.
- `validateDrafts` turns the example drafts into valid lines, and reports errors against the field the user typed into.
- `restoreDrafts` fills in fields missing from older saved data, and ignores empty or invalid storage.
- `lineToDraft` converts an AI-extracted line and maps its inferred fields to form fields.

## Not automated

Checked by hand in a headless browser at desktop and mobile widths: the form, results page, intake fallback message, lead form and shared report page. The real OpenAI call and real email sending have not been tested yet because no keys were set during development (see BUILD_LOG.md).
