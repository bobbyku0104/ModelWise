import type { Report } from './optimizer'

export type Verdict = 'efficient' | 'savings' | 'high-savings'

/** Below this, we tell the user honestly that their setup is already efficient. */
export const MEANINGFUL_SAVINGS_MONTHLY = 50
/** Above this, Meterline's committed capacity is worth a conversation. */
export const HIGH_SAVINGS_MONTHLY = 1000

export function verdict(report: Report): Verdict {
  const { monthlySavings } = report.totals
  if (monthlySavings < MEANINGFUL_SAVINGS_MONTHLY) return 'efficient'
  if (monthlySavings > HIGH_SAVINGS_MONTHLY) return 'high-savings'
  return 'savings'
}
