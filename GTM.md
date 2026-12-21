# Go-to-market

## Target user

The **founding engineer or CTO at a seed to Series A software company (5–40 people)** that has an LLM feature in production. They pay roughly $2,000–$30,000 a month in LLM API bills on a company card, and nobody owns that line item full time.

They aren't "AI startups" in general. They're teams that shipped a support bot, a document extractor or an agent eight months ago on whatever model was best that week, and haven't looked at it since.

## The moment they need it

Something just made the bill visible:

- the monthly invoice jumped 40% after a usage spike;
- the card was declined or hit a provider spend limit;
- an investor or finance person asked, "what's our gross margin on the AI feature?"

At that point they search for things like "openai api cost calculator", "reduce LLM API costs", "claude vs gpt price per token", "prompt caching savings" or "batch api discount". They want a number in five minutes, not a sales call.

## Where they spend time

- **Hacker News**: Show HN, and the comment threads under every model or pricing launch.
- **Reddit**: r/LocalLLaMA, r/OpenAI, r/ClaudeAI and r/SaaS.
- **Communities**: Latent Space (newsletter and Discord), MLOps Community Slack, Indie Hackers.
- **Newsletters**: TLDR AI, Ben's Bites, Latent Space.
- **X**: engineers posting screenshots of their API bill, and replies to provider pricing announcements.

## First 100 users in 30 days, no paid budget

A "user" here means someone who completes a report. The target is 100 completed reports from people outside my network.

1. **Days 1–3: seed with a worked example.** Publish a sample report for a realistic workload (a support bot with a long system prompt plus a nightly tagging job), with its share link and preview image.
2. **Days 3–30: answer bill complaints by hand.** Search X and Reddit daily for people posting about their LLM bill. Run their numbers and reply with a report link and one sentence on the biggest lever. Five a day is about 130 replies in the month. If 1 in 5 tries it on their own workload, that's about 25 users, and they are the highest-intent users we can find.
3. **Week 2: Show HN.** Lead with how the engine avoids double-counting and why AI is kept out of the math, because that's what HN cares about. I don't plan around the front page.
4. **Week 2: one technical write-up.** Post "What 40k support chats a month actually cost on six providers" on dev.to and Indie Hackers, and in r/LocalLLaMA where self-promotion rules allow. Data posts travel further than tool announcements.
5. **Week 3: personal network.** Ask each person from the customer conversations to run their real workload and forward it to two peers.
6. **Week 4: Product Hunt**, with the sample report as the gallery image.

## A channel only Meterline can use

**Reports pre-filled from real traffic.** Meterline runs a routing gateway, so it can offer this: "Point 24 hours of traffic at the gateway in pass-through mode and we'll send you a ModelWise report built from your actual request mix." No typing, no guessed token counts.

Independent calculators can only work from what users type in. This report comes from real traffic, so it's much more trustworthy.

## Good week-1 numbers

These are targets I'm setting before launch, not results:

| Metric | Week 1 target |
|---|---|
| Unique visitors | 1,500 |
| Reports calculated | 450 (30% of visitors) |
| Reports saved with an email | 45 (10% of reports) |
| Reports with $1,000+/month savings and an email | 7 |
| Call requests | 3 |
| Share links opened by someone other than the creator | 40 |
| Plain-English intake success rate | ≥ 85% of attempts |

If visitors arrive but fewer than 20% calculate a report, the page isn't convincing them. If reports are calculated but fewer than 5% are saved, they don't trust the numbers. I'd fix the weak step before pushing more traffic at it.
