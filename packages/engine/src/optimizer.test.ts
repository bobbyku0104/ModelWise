import { describe, expect, it } from 'vitest'
import { modelMonthlyCost } from './levers'
import { analyzeLine, analyzeWorkload } from './optimizer'
import { findModel } from './pricing'
import type { WorkloadLine } from './workload'

const DATE = '2026-12-17'

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: 'test',
    name: 'Test workload',
    modelId: 'claude-fable-5-2',
    requestsPerMonth: 100_000,
    inputTokens: 2000,
    outputTokens: 300,
    task: 'chat',
    requirement: 'good-enough',
    cachedPrefixShare: 0,
    batchableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  }
}

const leverTotal = (s: { downgrade: number; routing: number; caching: number; batch: number }) =>
  s.downgrade + s.routing + s.caching + s.batch

describe('analyzeLine', () => {
  it('downgrades only within the tiers the requirement allows', () => {
    const frontier = analyzeLine(line({ task: 'code', requirement: 'frontier' }), DATE)
    expect(frontier.plan.model.id).toBe('claude-sonnet-5-5')

    const goodEnough = analyzeLine(line({ task: 'code', requirement: 'good-enough' }), DATE)
    expect(goodEnough.plan.model.id).toBe('deepseek-flash')
    expect(goodEnough.savings.downgrade).toBeGreaterThan(0)
  })

  it('never double-counts: lever savings add up exactly to the total saving', () => {
    const lines = [
      line({ cachedPrefixShare: 0.7, batchableShare: 0.4 }),
      line({ modelId: 'gpt-4o', requirement: 'frontier', batchableShare: 1 }),
      line({ modelId: 'claude-sonnet-4-6', task: 'agentic', cachedPrefixShare: 0.9, alreadyCaching: true }),
      line({ modelId: 'gpt-oss-120b', requirement: 'cheapest', cachedPrefixShare: 0.5, batchableShare: 0.5 }),
    ]
    for (const l of lines) {
      const result = analyzeLine(l, DATE)
      expect(leverTotal(result.savings)).toBeCloseTo(result.currentCost - result.optimisedCost, 6)
      expect(result.optimisedCost - result.savings.meterline).toBeCloseTo(result.withMeterlineCost, 6)
    }
  })

  it('counts caching on the new model, not on the model being replaced', () => {
    const l = line({ inputTokens: 5000, cachedPrefixShare: 0.8 })
    const result = analyzeLine(l, DATE)
    const chosen = result.plan.model
    expect(chosen.id).not.toBe('claude-fable-5-2')

    const cachingOnChosen =
      modelMonthlyCost(chosen, l, { caching: false, batch: false }, DATE) -
      modelMonthlyCost(chosen, l, { caching: true, batch: false }, DATE)
    const fable = findModel('claude-fable-5-2')!
    const cachingOnReplaced =
      modelMonthlyCost(fable, l, { caching: false, batch: false }, DATE) -
      modelMonthlyCost(fable, l, { caching: true, batch: false }, DATE)

    expect(result.savings.caching).toBeCloseTo(cachingOnChosen)
    expect(result.savings.caching).toBeLessThan(cachingOnReplaced)
  })

  it('routes easy requests when no cheaper model meets a frontier requirement', () => {
    const result = analyzeLine(line({ modelId: 'gpt-4o', requirement: 'frontier' }), DATE)
    expect(result.plan.kind).toBe('route')
    expect(result.savings.routing).toBeGreaterThan(0)
    expect(result.savings.downgrade).toBe(0)
  })

  it('does not count a lever the user already uses as a saving', () => {
    const result = analyzeLine(
      line({ modelId: 'claude-haiku-5-5', inputTokens: 4000, cachedPrefixShare: 0.5, alreadyCaching: true }),
      DATE,
    )
    expect(result.plan.kind).toBe('stay')
    expect(result.savings.caching).toBe(0)
  })

  it('reports zero savings honestly when the setup is already efficient', () => {
    const result = analyzeLine(line({ modelId: 'claude-haiku-5-5' }), DATE)
    expect(result.plan.kind).toBe('stay')
    expect(result.optimisedCost).toBeCloseTo(result.currentCost)
    expect(leverTotal(result.savings)).toBeCloseTo(0)
  })

  it('skips models whose standard pricing does not cover the prompt size', () => {
    const result = analyzeLine(line({ modelId: 'claude-sonnet-5-5', inputTokens: 150_000 }), DATE)
    expect(result.plan.model.id).not.toBe('claude-haiku-5-5')
    expect(result.options.some((o) => o.label.includes('Haiku 5.5'))).toBe(false)
  })

  it('prefers the higher-quality model when two options cost the same', () => {
    // GPT-6 Luna (adequate) and Claude Haiku 5.5 (strong) have identical prices.
    const result = analyzeLine(
      line({ modelId: 'gpt-4o', task: 'classification', requirement: 'cheapest', inputTokens: 800, outputTokens: 20 }),
      DATE,
    )
    expect(result.plan.model.id).toBe('claude-haiku-5-5')
  })

  it('returns up to three options with exactly one recommended', () => {
    const result = analyzeLine(line(), DATE)
    expect(result.options.length).toBeLessThanOrEqual(3)
    expect(result.options.filter((o) => o.recommended)).toHaveLength(1)
    expect(result.options[0]?.recommended).toBe(true)
  })
})

describe('analyzeWorkload', () => {
  it('totals every line and applies the 20% Meterline discount to the optimised spend', () => {
    const report = analyzeWorkload(
      [line({ id: 'a' }), line({ id: 'b', modelId: 'gpt-4o', task: 'classification', batchableShare: 1 })],
      DATE,
    )
    const { totals } = report
    expect(totals.currentMonthly).toBeCloseTo(report.lines[0]!.currentCost + report.lines[1]!.currentCost)
    expect(totals.annualSavings).toBeCloseTo(totals.monthlySavings * 12)
    expect(totals.withMeterlineMonthly).toBeCloseTo(totals.optimisedMonthly * 0.8)
    expect(leverTotal(totals.levers)).toBeCloseTo(totals.monthlySavings, 6)
  })

  it('throws on an unknown model id', () => {
    expect(() => analyzeLine(line({ modelId: 'not-a-model' }), DATE)).toThrow('Unknown model')
  })
})
