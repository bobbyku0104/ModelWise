import { describe, expect, it } from 'vitest'
import { MODELS, PROVIDERS, findModel, pricesOn } from './pricing'

describe('pricing data', () => {
  it('has unique model ids', () => {
    const ids = MODELS.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cites an https source and a check date for every model', () => {
    for (const m of MODELS) {
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\//)
      expect(m.checkedOn, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('has sane price relationships', () => {
    for (const m of MODELS) {
      expect(m.input, m.id).toBeGreaterThan(0)
      expect(m.output, m.id).toBeGreaterThan(0)
      expect(m.batchDiscount, m.id).toBeGreaterThanOrEqual(0)
      expect(m.batchDiscount, m.id).toBeLessThan(1)
      if (m.cacheRead !== null) expect(m.cacheRead, m.id).toBeLessThan(m.input)
      if (m.cacheWrite !== null) expect(m.cacheWrite, m.id).toBeGreaterThanOrEqual(m.input)
      expect(m.cacheRead === null, m.id).toBe(m.cacheWrite === null)
    }
  })

  it('offers a current flagship and smallest model for all six providers', () => {
    expect(PROVIDERS).toHaveLength(6)
    for (const provider of PROVIDERS) {
      const current = MODELS.filter((m) => m.provider === provider.id && !m.legacy)
      expect(current.some((m) => m.tier === 'flagship'), provider.id).toBe(true)
      expect(current.some((m) => m.tier === 'small'), provider.id).toBe(true)
    }
  })
})

describe('pricesOn', () => {
  const flash = findModel('gemini-3.8-flash')!

  it('uses the current price before a published change', () => {
    expect(pricesOn(flash, '2026-12-31').input).toBe(0.75)
  })

  it('switches to the new price on the effective date', () => {
    expect(pricesOn(flash, '2027-01-01').input).toBe(1.5)
    expect(pricesOn(flash, '2027-01-01').output).toBe(7.5)
  })

  it('returns list prices for models without a scheduled change', () => {
    const haiku = findModel('claude-haiku-5-5')!
    expect(pricesOn(haiku, '2030-01-01')).toEqual({ input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 })
  })
})
