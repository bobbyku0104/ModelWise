import type { Report } from '@modelwise/engine'
import { formatPercent, formatUsd } from '../../lib/format'

export function HeadlineStats({ totals }: { totals: Report['totals'] }) {
  const stats = [
    { label: 'You spend today', value: `${formatUsd(totals.currentMonthly)}`, unit: '/mo' },
    { label: 'Optimised spend', value: `${formatUsd(totals.optimisedMonthly)}`, unit: '/mo' },
  ]

  return (
    <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-surface p-5">
          <dt className="text-sm text-muted">{stat.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {stat.value}
            <span className="text-base font-normal text-muted">{stat.unit}</span>
          </dd>
        </div>
      ))}
      <div className="bg-accent-soft p-5">
        <dt className="text-sm text-accent-strong">Annual savings</dt>
        <dd className="mt-1 text-3xl font-semibold tabular-nums text-accent-strong">
          {formatUsd(totals.annualSavings)}
        </dd>
        <dd className="text-sm text-accent-strong">
          {formatPercent(totals.monthlySavings, totals.currentMonthly)} less every month
        </dd>
      </div>
    </dl>
  )
}
