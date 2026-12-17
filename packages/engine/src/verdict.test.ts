import { describe, expect, it } from 'vitest'
import type { Report } from './optimizer'
import { verdict } from './verdict'

function reportSaving(monthlySavings: number): Report {
  const zero = { downgrade: 0, routing: 0, caching: 0, batch: 0, meterline: 0 }
  return {
    pricingDate: '2026-12-17',
    lines: [],
    totals: {
      currentMonthly: 5000,
      optimisedMonthly: 5000 - monthlySavings,
      withMeterlineMonthly: 0,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      levers: zero,
    },
  }
}

describe('verdict', () => {
  it('calls savings under $50/month efficient rather than inventing a win', () => {
    expect(verdict(reportSaving(0))).toBe('efficient')
    expect(verdict(reportSaving(49.99))).toBe('efficient')
  })

  it('reports ordinary savings between $50 and $1,000/month', () => {
    expect(verdict(reportSaving(50))).toBe('savings')
    expect(verdict(reportSaving(1000))).toBe('savings')
  })

  it('flags savings over $1,000/month for the Meterline offer', () => {
    expect(verdict(reportSaving(1000.01))).toBe('high-savings')
  })
})
