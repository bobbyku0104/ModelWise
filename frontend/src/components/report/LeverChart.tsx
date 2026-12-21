import type { LeverSavings } from '@modelwise/engine'
import { formatUsd } from '../../lib/format'

const LEVERS: { key: keyof Omit<LeverSavings, 'meterline'>; label: string }[] = [
  { key: 'downgrade', label: 'Model downgrade' },
  { key: 'routing', label: 'Routing' },
  { key: 'caching', label: 'Prompt caching' },
  { key: 'batch', label: 'Batch pricing' },
]

// Four bars don't need a charting library: plain HTML keeps the report fast on phones
// and readable by screen readers without a separate table.
export function LeverChart({ levers }: { levers: LeverSavings }) {
  const data = LEVERS.map(({ key, label }) => ({ label, value: levers[key] }))
  const max = Math.max(...data.map((d) => d.value), 1)

  return (
    <figure className="rounded-lg border border-line bg-surface p-5">
      <figcaption className="mb-4">
        <h2 className="font-semibold">Where the savings come from</h2>
        <p className="text-sm text-muted">Monthly savings per lever, applied in this order.</p>
      </figcaption>

      <ol className="flex flex-col gap-3">
        {data.map(({ label, value }) => (
          <li key={label} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 text-sm">
            <span>{label}</span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-5 rounded-r bg-chart"
                style={{ width: `calc((100% - 5.5rem) * ${value / max})`, minWidth: 2 }}
              />
              <span className="whitespace-nowrap tabular-nums">{formatUsd(value)}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
