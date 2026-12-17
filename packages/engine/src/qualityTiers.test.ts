import { describe, expect, it } from 'vitest'
import { findModel } from './pricing'
import { QUALITY_TIERS, TASK_TYPES, meetsRequirement, qualityTier } from './qualityTiers'

describe('quality tiers', () => {
  it('only tiers current models that exist in the pricing data', () => {
    for (const task of TASK_TYPES) {
      for (const modelId of Object.keys(QUALITY_TIERS[task])) {
        const model = findModel(modelId)
        expect(model, `${task}: ${modelId}`).toBeDefined()
        expect(model?.legacy, `${task}: ${modelId}`).toBe(false)
      }
    }
  })

  it('has at least one frontier model for every task type', () => {
    for (const task of TASK_TYPES) {
      expect(Object.values(QUALITY_TIERS[task]), task).toContain('frontier')
    }
  })

  it('returns null for a model with no supporting score', () => {
    expect(qualityTier('gpt-oss-20b', 'classification')).toBeNull()
    expect(qualityTier('gpt-4o', 'chat')).toBeNull()
  })
})

describe('meetsRequirement', () => {
  it('accepts only frontier models when the user must stay frontier', () => {
    expect(meetsRequirement('claude-opus-5-5', 'code', 'frontier')).toBe(true)
    expect(meetsRequirement('gpt-6.2-sol', 'code', 'frontier')).toBe(false)
  })

  it('accepts strong models for good-enough but not adequate ones', () => {
    expect(meetsRequirement('deepseek-flash', 'chat', 'good-enough')).toBe(true)
    expect(meetsRequirement('gpt-6-luna', 'chat', 'good-enough')).toBe(false)
  })

  it('accepts adequate models when the user wants the cheapest that works', () => {
    expect(meetsRequirement('gpt-6-luna', 'classification', 'cheapest')).toBe(true)
  })

  it('never accepts an unrated model, whatever the requirement', () => {
    expect(meetsRequirement('ministral-3-3b', 'classification', 'cheapest')).toBe(false)
  })
})
