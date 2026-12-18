import { ASSUMPTIONS, MEANINGFUL_SAVINGS_MONTHLY, verdict, type Report } from '@modelwise/engine'
import { formatUsd } from '../../lib/format'

/** On a shared page there is no save form, so calls to action that point at it are left out. */
export function VerdictBanner({ report, shared = false }: { report: Report; shared?: boolean }) {
  const result = verdict(report)
  const { totals } = report
  const meterlinePercent = ASSUMPTIONS.meterlineDiscount * 100

  if (result === 'efficient') {
    return (
      <section className="rounded-lg border border-line bg-surface p-5">
        <h2 className="font-semibold">Your setup is already efficient.</h2>
        <p className="mt-1 text-sm text-muted">
          We couldn't find more than {formatUsd(MEANINGFUL_SAVINGS_MONTHLY)}/month to save, and we won't invent savings
          that aren't there. Prices drop often, so we can tell you when a cheaper option appears for your stack.
        </p>
        {!shared && (
          <a href="#save-report" className="btn btn-secondary mt-4">
            Tell me when prices drop
          </a>
        )}
      </section>
    )
  }

  if (result === 'high-savings') {
    return (
      <section className="rounded-lg border border-accent bg-surface p-5">
        <h2 className="font-semibold">
          Meterline can save you another {formatUsd(totals.levers.meterline)}/month on top.
        </h2>
        <p className="mt-1 text-sm text-muted">
          Committed-use capacity through Meterline takes {meterlinePercent}% off list price (an assumed flat rate), and
          our routing gateway sends each request to the cheapest model that can handle it, so you don't have to build
          the changes above yourself.
        </p>
        {!shared && (
          <>
            <a href="#save-report" className="btn btn-primary mt-4">
              Book a 20-minute call
            </a>
            <p className="mt-2 text-xs text-muted">Leave your email below and tick the call box.</p>
          </>
        )}
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h2 className="font-semibold">You could save {formatUsd(totals.monthlySavings)} every month.</h2>
      <p className="mt-1 text-sm text-muted">
        The changes below are ordered by impact.
        {!shared && ' Save the report to keep the numbers and share them with your team.'}
      </p>
    </section>
  )
}
