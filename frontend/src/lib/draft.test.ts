import { describe, expect, it } from 'vitest'
import { exampleDrafts, lineToDraft, newLineDraft, parseAmount, restoreDrafts, validateDrafts } from './draft'

describe('parseAmount', () => {
  it('reads plain numbers, separators and k/m suffixes', () => {
    expect(parseAmount('40000')).toBe(40_000)
    expect(parseAmount('40,000')).toBe(40_000)
    expect(parseAmount('40k')).toBe(40_000)
    expect(parseAmount('1.5M')).toBe(1_500_000)
  })

  it('returns NaN for empty or unreadable input', () => {
    expect(parseAmount('')).toBeNaN()
    expect(parseAmount('lots')).toBeNaN()
    expect(parseAmount('-5')).toBeNaN()
  })
})

describe('validateDrafts', () => {
  it('turns the example drafts into valid workload lines', () => {
    const result = validateDrafts(exampleDrafts())
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lines[0]).toMatchObject({ requestsPerMonth: 40_000, inputTokens: 3000, cachedPrefixShare: 0.7 })
      expect(result.lines[1]).toMatchObject({ batchableShare: 1, task: 'classification' })
    }
  })

  it('reports errors against the field the user typed into', () => {
    const draft = { ...newLineDraft(1), requestsPerMonth: 'lots', inputTokens: '1000', outputTokens: '100', prefixPercent: '150' }
    const result = validateDrafts([draft])
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors[draft.id]?.requestsPerMonth).toMatch(/number/)
      expect(result.errors[draft.id]?.prefixPercent).toMatch(/0 to 100/)
    }
  })
})

describe('restoreDrafts', () => {
  it('fills in fields missing from older saved data', () => {
    const restored = restoreDrafts([{ name: 'Saved bot', requestsPerMonth: '10k' }])
    expect(restored?.[0]).toMatchObject({ name: 'Saved bot', requestsPerMonth: '10k', task: 'chat' })
  })

  it('ignores storage that is empty or not a list', () => {
    expect(restoreDrafts(null)).toBeNull()
    expect(restoreDrafts({})).toBeNull()
    expect(restoreDrafts([])).toBeNull()
  })
})

describe('lineToDraft', () => {
  it('converts an AI-extracted line and maps inferred schema fields to form fields', () => {
    const draft = lineToDraft(
      {
        id: 'x',
        name: 'Support bot',
        modelId: 'gpt-4o',
        requestsPerMonth: 40_000,
        inputTokens: 1500,
        outputTokens: 300,
        task: 'chat',
        requirement: 'good-enough',
        cachedPrefixShare: 0.6,
        batchableShare: 0,
        alreadyCaching: false,
        alreadyBatching: false,
      },
      ['inputTokens', 'cachedPrefixShare'],
    )
    expect(draft).toMatchObject({ requestsPerMonth: '40000', prefixPercent: '60', inferred: ['inputTokens', 'prefixPercent'] })
    expect(draft).not.toHaveProperty('cachedPrefixShare')
  })
})
