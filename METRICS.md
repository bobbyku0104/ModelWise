# Metrics

People open ModelWise when their bill surprises them, which is a few times a year at most. Daily or weekly active users would mostly measure our own marketing pushes. The metrics below measure whether the tool finds real savings and turns them into conversations Meterline can act on.

## North Star: qualified reports saved per week

A **qualified report** is a report saved with an email that shows **$1,000 or more of monthly savings**. That's the same threshold at which the app promotes Meterline.

It captures both sides at once:

- **For the user:** we found savings big enough to matter, and they trusted the result enough to give an email.
- **For Meterline:** it's a lead with a known workload, a known spend and a known savings figure. That's a sales conversation, not a cold email.

It can be computed from data we already store: `Report.monthlySavings` joined to `Lead`. No new tracking is needed to start.

## Three input metrics

1. **Completed reports from new visitors** (visitors × calculate rate). This measures whether the landing page and the plain-English intake get people to a result. It breaks down into traffic, intake success rate, and the share of visitors who press Calculate.
2. **Save rate**: saved reports ÷ completed reports. This is the trust metric. People don't give an email to a number they don't believe. It should be split by savings band, because a low save rate on high-savings reports means the big numbers look too good to be true.
3. **Share-link visits per saved report**: views of `/r/:id` by someone other than the creator. This is the growth loop. Each shared report brings in a visitor whose team probably looks similar.

## What I'd instrument first

These are counted server-side, without third-party trackers, because the FAQ promises we don't track people:

1. `report_calculated`, with the savings band and whether intake or the manual form was used. The browser computes reports locally, so it needs a small ping to the API.
2. `intake_result`: success, fallback reason (timeout, refusal, invalid schema) or cap hit. This tells us whether the AI feature helps or just adds a failure point.
3. `share_view`: a hit on `/r/:id` or `/og/:id.png`. The API already serves both, so this is a counter, not a new system.
4. `call_requested`. This already exists as `Lead.wantsCall`.

## The number that would change direction

**After 1,000 completed reports, if fewer than 5% clear $1,000 a month in savings**, the people finding the tool are too small to be Meterline customers. I'd stop broad launch channels (HN, Product Hunt) and focus on the gateway channel and engineering leads at larger companies.

A second warning sign: **a save rate under 5% on high-savings reports**. That would mean users don't believe the big numbers. The fix is more transparency in the report (assumptions, sources, "run this eval before switching"), not more traffic.
