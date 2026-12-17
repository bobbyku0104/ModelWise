import type { LeverSavings } from '@modelwise/engine'
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatUsd } from '../../lib/format'

const LEVERS: { key: keyof Omit<LeverSavings, 'meterline'>; label: string }[] = [
  { key: 'downgrade', label: 'Model downgrade' },
  { key: 'routing', label: 'Routing' },
  { key: 'caching', label: 'Prompt caching' },
  { key: 'batch', label: 'Batch pricing' },
]

export function LeverChart({ levers }: { levers: LeverSavings }) {
  const data = LEVERS.map(({ key, label }) => ({ label, value: levers[key] }))

  return (
    <figure className="rounded-lg border border-line bg-surface p-5">
      <figcaption className="mb-3">
        <h2 className="font-semibold">Where the savings come from</h2>
        <p className="text-sm text-muted">Monthly savings per lever, applied in this order.</p>
      </figcaption>

      <div className="h-48" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 600, height: 192 }}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }} barCategoryGap={10}>
            <XAxis type="number" hide domain={[0, 'dataMax']} />
            <YAxis
              type="category"
              dataKey="label"
              width={120}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--color-ink)', fontSize: 13 }}
            />
            <Tooltip
              cursor={{ fill: 'var(--color-canvas)' }}
              formatter={(value) => [`${formatUsd(Number(value))}/mo`, 'Saves']}
              contentStyle={{ borderRadius: 6, borderColor: 'var(--color-line)', fontSize: 13 }}
            />
            <Bar
              dataKey="value"
              fill="var(--color-chart)"
              radius={[0, 4, 4, 0]}
              maxBarSize={22}
              minPointSize={2}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="value"
                position="right"
                formatter={(value) => formatUsd(Number(value))}
                style={{ fill: 'var(--color-ink)', fontSize: 13 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>Monthly savings per lever</caption>
        <thead>
          <tr>
            <th scope="col">Lever</th>
            <th scope="col">Monthly savings</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{formatUsd(row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
