# Landing copy

## Hero

**Headline (8 words):** Find out what your LLM bill should cost.

**Subheadline (20 words):** Describe your workload in plain English. See cheaper models, prompt caching and batch savings in under a minute. No sign-up.

## Calls to action

- **Primary:** Check my LLM bill
- **Secondary:** Try an example

## Social proof

> **MOCKED: placeholder copy for layout only. These are not real users or real results.**
>
> "We'd been sending ticket tagging to a frontier model for a year. The report showed it was 70% of our bill." (Backend lead, Series A support-software company, *mocked*)
>
> "The useful part was seeing which saving came from caching and which from switching models." (CTO, seed-stage legal-tech startup, *mocked*)
>
> **$X saved per month across N reports** (*mocked; this would be computed from saved reports once there is real data*)

## FAQ

**Is my data stored?**

Your form is saved in your own browser so it survives a reload. When you calculate, the workload numbers and results are saved under a random link so the report can be shared. That link contains no name, email or company.

Your email, company and role are stored only if you choose to save the report. They're never shown on the public page.

If you use the plain-English box, your description is sent to OpenAI to be turned into form fields. We don't save the text, and we ask OpenAI not to store the response.

**How accurate is this?**

The arithmetic is exact for the numbers you enter. Prices come from each provider's official pricing page, and the check date is listed in PRICING_SOURCES.md.

The estimates are only as good as your inputs, and a few things are fixed assumptions:

- a 90% cache hit rate on repeated prefixes;
- 30% of requests routed to a small model when routing is suggested;
- Meterline's flat 20% discount.

Model suggestions come from public benchmarks (see MODEL_TIERS.md), not from testing your prompts. Before switching, run a small eval on your own data.

**Do I need to know my exact token counts?**

No. Describe the workload in a sentence and we'll fill in typical values. Every inferred value is marked so you can check and change it before anything is calculated.

**Why is this free?**

It's built by Meterline, which sells discounted committed LLM capacity and a routing gateway. If your savings are large, we'll offer a call. If they're small, we'll say so. Either way, the report is yours to keep and share.

**What does the AI decide?**

Only how to turn your description into form fields. Prices, savings and recommendations are calculated by ordinary code that gives the same answer every time. Every price and quality ranking traces back to a public source.
