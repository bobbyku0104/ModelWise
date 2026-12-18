import { describe, expect, it } from 'vitest'
import { leadSchema } from './lead'

const base = { reportId: 'AbCdEfGh1234', email: 'dev@example.com' }

describe('leadSchema', () => {
  it('accepts an email with optional details left blank', () => {
    const result = leadSchema.safeParse({ ...base, company: '  ', role: '' })
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({ company: undefined, role: undefined, wantsCall: false })
  })

  it('rejects an invalid email or report id', () => {
    expect(leadSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false)
    expect(leadSchema.safeParse({ ...base, reportId: 'short' }).success).toBe(false)
  })

  it('rejects an unknown spend band', () => {
    expect(leadSchema.safeParse({ ...base, spendBand: 'a-lot' }).success).toBe(false)
  })
})
