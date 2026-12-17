import { describe, expect, it } from 'vitest'
import { workloadLineSchema, workloadSchema } from './workload'

const valid = {
  id: 'a',
  name: 'Support bot',
  modelId: 'gpt-4o',
  requestsPerMonth: 40_000,
  inputTokens: 3000,
  outputTokens: 300,
  task: 'chat',
  requirement: 'good-enough',
  cachedPrefixShare: 0.7,
  batchableShare: 0,
  alreadyCaching: false,
  alreadyBatching: false,
}

describe('workloadLineSchema', () => {
  it('accepts a complete, valid line', () => {
    expect(workloadLineSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects a model that is not in the pricing data', () => {
    const result = workloadLineSchema.safeParse({ ...valid, modelId: 'gpt-99' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['modelId'])
  })

  it('rejects shares outside 0–1 and unknown task types', () => {
    expect(workloadLineSchema.safeParse({ ...valid, cachedPrefixShare: 70 }).success).toBe(false)
    expect(workloadLineSchema.safeParse({ ...valid, task: 'poetry' }).success).toBe(false)
  })

  it('rejects fractional or zero request counts', () => {
    expect(workloadLineSchema.safeParse({ ...valid, requestsPerMonth: 0 }).success).toBe(false)
    expect(workloadLineSchema.safeParse({ ...valid, requestsPerMonth: 10.5 }).success).toBe(false)
  })
})

describe('workloadSchema', () => {
  it('requires between 1 and 10 lines', () => {
    expect(workloadSchema.safeParse([]).success).toBe(false)
    expect(workloadSchema.safeParse(Array(11).fill(valid)).success).toBe(false)
    expect(workloadSchema.safeParse([valid]).success).toBe(true)
  })
})
