import type { Report, WorkloadLine } from '@modelwise/engine'
import type { ReactNode } from 'react'
import { AssumptionsNote } from './AssumptionsNote'
import { HeadlineStats } from './HeadlineStats'
import { LeverChart } from './LeverChart'
import { LineBreakdown } from './LineBreakdown'
import { VerdictBanner } from './VerdictBanner'

type Props = {
  report: Report
  lines: WorkloadLine[]
  /** Slot for the lead-capture form, rendered after the breakdown. */
  children?: ReactNode
}

export default function ReportView({ report, lines, children }: Props) {
  const linesById = new Map(lines.map((line) => [line.id, line]))
  const hasSavings = report.totals.monthlySavings > 0
  const byImpact = [...report.lines].sort(
    (a, b) => b.currentCost - b.optimisedCost - (a.currentCost - a.optimisedCost),
  )

  return (
    <div className="flex flex-col gap-6">
      <HeadlineStats totals={report.totals} />
      <VerdictBanner report={report} />
      {hasSavings && <LeverChart levers={report.totals.levers} />}

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Line by line</h2>
        {byImpact.map((result) => {
          const line = linesById.get(result.lineId)
          return line && <LineBreakdown key={result.lineId} line={line} result={result} />
        })}
      </section>

      {children}
      <AssumptionsNote pricingDate={report.pricingDate} />
    </div>
  )
}
