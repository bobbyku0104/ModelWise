import { describe, expect, it } from 'vitest'
import { monthlyCost, requestCost } from './tokenCost'

const price = { inputPerMillion: 2, outputPerMillion: 8 }

describe('requestCost', () => {
  it('prices input and output tokens separately per million', () => {
    expect(requestCost(price, 1_000_000, 0)).toBe(2)
    expect(requestCost(price, 0, 1_000_000)).toBe(8)
    expect(requestCost(price, 1000, 500)).toBeCloseTo(0.006)
  })

  it('returns zero for an empty request', () => {
    expect(requestCost(price, 0, 0)).toBe(0)
  })
})

describe('monthlyCost', () => {
  it('multiplies per-request cost by monthly volume', () => {
    expect(monthlyCost(price, 40_000, 1000, 500)).toBeCloseTo(240)
  })
})
