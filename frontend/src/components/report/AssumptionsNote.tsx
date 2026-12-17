import { ASSUMPTIONS, PRICES_CHECKED_ON } from '@modelwise/engine'

const SOURCES_URL = 'https://github.com/bobbyku0104/ModelWise/blob/main/PRICING_SOURCES.md'
const TIERS_URL = 'https://github.com/bobbyku0104/ModelWise/blob/main/MODEL_TIERS.md'

export function AssumptionsNote({ pricingDate }: { pricingDate: string }) {
  const pct = (share: number) => `${Math.round(share * 100)}%`

  return (
    <section className="text-xs text-muted">
      <h2 className="mb-2 text-sm font-semibold text-ink">How we calculated this</h2>
      <ul className="list-disc space-y-1 pl-4">
        <li>
          List prices from each provider's official pricing page, checked {PRICES_CHECKED_ON}, applied as of{' '}
          {pricingDate}. <a className="underline" href={SOURCES_URL}>See every source</a>.
        </li>
        <li>
          A model is only recommended if public benchmarks rate it at or above your quality bar for the task.{' '}
          <a className="underline" href={TIERS_URL}>See the tiers</a>.
        </li>
        <li>
          Levers are applied in order (model choice, then caching, then batch) and each is measured on what's left, so
          nothing is counted twice.
        </li>
        <li>
          Assumes {pct(ASSUMPTIONS.cacheHitRate)} of repeated-prefix reads hit the cache, and no caching for prefixes
          under {ASSUMPTIONS.minCacheablePrefixTokens.toLocaleString('en-US')} tokens.
        </li>
        <li>Routing assumes {pct(ASSUMPTIONS.routingShare)} of requests are easy enough for a smaller model.</li>
        <li>
          Meterline's discount is an assumed flat {pct(ASSUMPTIONS.meterlineDiscount)} off list price, shown separately
          and not included in the savings above.
        </li>
        <li>
          Costs use the token counts you entered. Reasoning models at high effort can produce more output tokens than
          that.
        </li>
      </ul>
    </section>
  )
}
