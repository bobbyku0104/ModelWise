# Unit economics

All numbers below are **assumptions** chosen to be roughly plausible. None of them are measured. They show which inputs matter.

## What a converted customer is worth

| Assumption | Value |
|---|---|
| Average list-price LLM spend of a converted customer | $6,000 / month |
| Meterline price (brief: flat 20% off list) | $4,800 / month → **$57,600 ARR** |
| Meterline gross margin on resold capacity | 15% of revenue → $720 / month |
| Average customer lifetime | 18 months |
| **Lifetime gross profit (LTV)** | $720 × 18 = **$12,960** |
| Maximum CAC at a 3:1 LTV:CAC ratio | **$4,320** |

**Why $6,000 a month:** ModelWise offers a call only when it finds more than $1,000/month of savings. Typical savings are 30–60%, so that implies at least $2,000–3,000 of spend. The teams that actually book a call will skew larger.

## Conversion rates needed

| Step | Assumed rate |
|---|---|
| Completed report → call booked | 1.5% (about 15% of reports clear $1,000/month; 1 in 10 of those books) |
| Call → paying customer | 20% |
| **Report → paying customer** | **0.3%, so about 333 reports per customer** |

Each call costs about $150: an hour of a salesperson plus prep, at an assumed $100/hour. Five calls per customer means **$750 of sales cost per customer**. That cost applies to every channel below.

## CAC per channel

Founder time is valued at an assumed $50/hour, because the plan has no paid budget.

| Channel (from GTM.md) | Cost | Reports | Customers | CAC |
|---|---|---|---|---|
| Show HN + technical write-up | 15 h = $750 | 600 | 1.8 | ($750 + 9 calls × $150) / 1.8 ≈ **$1,170** |
| Product Hunt | 10 h = $500 | 300 | 0.9 | ($500 + $675) / 0.9 ≈ **$1,310** |
| Manual replies to bill complaints | 32 h = $1,625 | 25 | 0.25 (5% book, 20% close) | ≈ **$7,250** |
| Shared report links (growth loop) | ~$0 marginal | n/a | n/a | sales cost only, ≈ **$750** |
| Meterline gateway pre-filled reports | 80 h build = $4,000, spread over 20 customers | n/a | 10% book, 40% close | $200 + 2.5 calls × $150 ≈ **$575** |
| *Paid search, for comparison* | *$4 CPC (unverified guess), 30% of clicks calculate* | *$13 per report* | *0.003 per report* | *≈ $5,200* |

**What this says:**

- Manual replies cost more than a customer is worth. Worth doing in month one as research, not acquisition.
- Paid search sits above the $4,320 ceiling at these rates. It only works if report-to-customer conversion roughly doubles.
- The cheapest channels are the ones the product creates itself: shared links and gateway reports.

## $1M ARR in 18 months

At $57,600 ARR per customer, $1M needs **18 customers**. Plan for **20** to allow for some churn.

- 20 customers × 333 reports = **6,700 completed reports** over 18 months, or **about 370 a month**.
- 20 customers × 5 calls = **100 sales calls**, or about 6 a month.

That looks achievable, but it depends heavily on customer size and on how ARR is counted:

| Scenario | ARR per customer | Customers | Reports needed | Per month |
|---|---|---|---|---|
| Base case: $6k/month spend, revenue counted gross | $57,600 | 18 | 6,000 | 330 |
| Smaller customers: $1.5k/month spend | $14,400 | 70 | 23,300 | 1,300 |
| $6k/month, but ARR counted as Meterline's margin only | $8,640 | 116 | 38,700 | 2,150 |

**What has to be true:**

1. The average converted customer spends **at least about $5,000/month** on LLM APIs. If most leads are $500/month hobby projects, organic traffic can't reach the target.
2. **At least 0.3% of reports turn into paying customers.**
3. Traffic holds at **about 400 completed reports a month** after the launch spike, mostly from search, shared links and the gateway channel rather than one-off launches.
4. If Meterline books revenue net (margin only), the gateway channel has to work, because organic traffic alone won't produce 2,000+ reports a month.
