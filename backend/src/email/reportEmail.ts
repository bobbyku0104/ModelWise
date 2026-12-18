import type { Report } from '@modelwise/engine'
import type { EmailMessage } from './mailer'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

type ReportEmailInput = {
  to: string
  reportId: string
  reportUrl: string
  totals: Report['totals']
  wantsCall: boolean
  wantsPriceAlerts: boolean
}

/** Contains only numbers and our own text, never anything the user typed, so nothing needs escaping. */
export function buildReportEmail({ to, reportId, reportUrl, totals, wantsCall, wantsPriceAlerts }: ReportEmailInput): EmailMessage {
  const saving = totals.monthlySavings >= 1
  const subject = saving
    ? `Your ModelWise report: save ${usd.format(totals.monthlySavings)} a month`
    : 'Your ModelWise report'

  const summary = saving
    ? `You spend about ${usd.format(totals.currentMonthly)} a month on LLM APIs today. With the changes in your report, that drops to ${usd.format(totals.optimisedMonthly)}, saving ${usd.format(totals.annualSavings)} a year.`
    : `You spend about ${usd.format(totals.currentMonthly)} a month on LLM APIs, and your setup is already efficient.`

  const extras = [
    wantsCall && 'A Meterline engineer will email you to find a time for a 20-minute call.',
    wantsPriceAlerts && "We'll email you if a provider's price change would save you money.",
  ].filter((line): line is string => Boolean(line))

  const text = [summary, '', `Your report: ${reportUrl}`, ...(extras.length ? ['', ...extras] : [])].join('\n')
  const html = `<p>${summary}</p>
<p><a href="${reportUrl}">Open your report</a></p>
${extras.map((line) => `<p>${line}</p>`).join('\n')}
<p style="color:#5b6472;font-size:12px">Sent by ModelWise because you asked for a copy of your report.</p>`

  return { to, subject, html, text, idempotencyKey: `report-email/${reportId}/${to}` }
}
