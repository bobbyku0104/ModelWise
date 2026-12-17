import { TASK_LABELS, type LineResult, type QualityTier, type WorkloadLine } from '@modelwise/engine'
import { formatCount, formatPercent, formatUsd } from '../../lib/format'

const TIER_LABELS: Record<QualityTier, string> = {
  frontier: 'Frontier',
  strong: 'Strong',
  adequate: 'Adequate',
}

type Props = {
  line: WorkloadLine
  result: LineResult
}

export function LineBreakdown({ line, result }: Props) {
  const saving = result.currentCost - result.optimisedCost
  const recommended = result.options.find((option) => option.recommended)

  return (
    <article className="rounded-lg border border-line bg-surface p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{line.name}</h3>
        <p className="text-sm text-muted">
          {TASK_LABELS[line.task]} · {formatCount(line.requestsPerMonth)} requests/mo
        </p>
      </header>

      <div className="mt-4 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">Today</p>
          <p className="font-medium">{result.currentModel.name}</p>
          <p className="text-sm tabular-nums text-muted">{formatUsd(result.currentCost)}/mo</p>
        </div>
        <span aria-hidden="true" className="hidden text-muted sm:block">
          →
        </span>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">Recommended</p>
          <p className="font-medium">{recommended?.label ?? 'No change'}</p>
          <p className="text-sm tabular-nums text-muted">{formatUsd(result.optimisedCost)}/mo with caching and batch</p>
        </div>
        <div className="rounded-md bg-accent-soft px-3 py-2 text-accent-strong sm:text-right">
          <p className="text-lg font-semibold tabular-nums">{formatUsd(saving)}/mo</p>
          <p className="text-xs">{formatPercent(saving, result.currentCost)} saved</p>
        </div>
      </div>

      <p className="mt-4 text-sm">{result.reason}</p>

      <div className="mt-4">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Top options for {line.name}</caption>
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="py-2 pr-3 font-medium">Option</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Monthly</th>
              <th scope="col" className="py-2 pr-3 font-medium">Quality</th>
              <th scope="col" className="hidden py-2 font-medium sm:table-cell">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {result.options.map((option) => (
              <tr key={option.label} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-3 font-medium">
                  {option.label}
                  {option.recommended && (
                    <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent-strong">
                      Best
                    </span>
                  )}
                  <span className="mt-0.5 block text-xs font-normal text-muted sm:hidden">{option.tradeoff}</span>
                </th>
                <td className="py-2 pr-3 text-right align-top tabular-nums sm:align-middle">
                  {formatUsd(option.monthlyCost)}
                </td>
                <td className="py-2 pr-3 align-top sm:align-middle">{option.tier ? TIER_LABELS[option.tier] : 'Not rated'}</td>
                <td className="hidden py-2 text-muted sm:table-cell">{option.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {result.warnings.length > 0 && (
        <ul className="mt-4 space-y-1 text-xs text-warn">
          {result.warnings.map((warning) => (
            <li key={warning}>Note: {warning}</li>
          ))}
        </ul>
      )}
    </article>
  )
}
