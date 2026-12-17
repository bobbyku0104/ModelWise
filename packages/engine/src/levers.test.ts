import { describe, expect, it } from 'vitest'
import { modelMonthlyCost } from './levers'
import { findModel } from './pricing'
import type { WorkloadLine } from './workload'

const DATE = '2026-12-17'
const sonnet = findModel('claude-sonnet-5-5')!
const gptOss = findModel('gpt-oss-120b')!

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: 'test',
    name: 'Test workload',
    modelId: 'claude-sonnet-5-5',
    requestsPerMonth: 100_000,
    inputTokens: 4000,
    outputTokens: 0,
    task: 'chat',
    requirement: 'good-enough',
    cachedPrefixShare: 0.5,
    batchableShare: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    ...overrides,
  }
}

describe('modelMonthlyCost', () => {
  it('prices input and output at list rates with no levers', () => {
    // 10,000 × (1000 × $2 + 200 × $10) / 1M = $40
    const cost = modelMonthlyCost(sonnet, line({ requestsPerMonth: 10_000, inputTokens: 1000, outputTokens: 200 }), { caching: false, batch: false }, DATE)
    expect(cost).toBeCloseTo(40)
  })

  it('bills the cached prefix at a blend of cache-read and cache-write prices', () => {
    // List: 100k × 4000 × $2 / 1M = $800
    // Cached: 2000 uncached × $2 + 2000 prefix × (0.9 × $0.10 + 0.1 × $2.50) = 4000 + 680 → $468
    expect(modelMonthlyCost(sonnet, line(), { caching: false, batch: false }, DATE)).toBeCloseTo(800)
    expect(modelMonthlyCost(sonnet, line(), { caching: true, batch: false }, DATE)).toBeCloseTo(468)
  })

  it('gives no caching benefit for short prefixes or low traffic', () => {
    const shortPrefix = line({ inputTokens: 1000 })
    const lowTraffic = line({ requestsPerMonth: 5000 })
    for (const l of [shortPrefix, lowTraffic]) {
      expect(modelMonthlyCost(sonnet, l, { caching: true, batch: false }, DATE)).toBeCloseTo(
        modelMonthlyCost(sonnet, l, { caching: false, batch: false }, DATE),
      )
    }
  })

  it('stacks batch on top of caching when the provider allows it', () => {
    // Anthropic: $468 cached × 0.5 batch = $234
    expect(modelMonthlyCost(sonnet, line({ batchableShare: 1 }), { caching: true, batch: true }, DATE)).toBeCloseTo(234)
  })

  it('takes the better of batch or caching when they do not stack', () => {
    // Groq gpt-oss-120b. List $132; cached $102.30; batch alone $66 → batched requests pay $66
    const l = line({ modelId: 'gpt-oss-120b', batchableShare: 1 })
    expect(modelMonthlyCost(gptOss, l, { caching: true, batch: false }, DATE)).toBeCloseTo(102.3)
    expect(modelMonthlyCost(gptOss, l, { caching: true, batch: true }, DATE)).toBeCloseTo(66)
  })

  it('only discounts the share of requests that can wait', () => {
    // Half batched: 0.5 × $468 + 0.5 × $234 = $351
    expect(modelMonthlyCost(sonnet, line({ batchableShare: 0.5 }), { caching: true, batch: true }, DATE)).toBeCloseTo(351)
  })

  it('uses the price in effect on the report date', () => {
    const flash = findModel('gemini-3.8-flash')!
    const l = line({ modelId: 'gemini-3.8-flash', cachedPrefixShare: 0 })
    const levers = { caching: false, batch: false }
    expect(modelMonthlyCost(flash, l, levers, '2027-01-01')).toBeCloseTo(2 * modelMonthlyCost(flash, l, levers, DATE))
  })
})
