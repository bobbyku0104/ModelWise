import { describe, expect, it } from 'vitest'
import { createMemorySpendGuard } from './spendGuard'

describe('memory spend guard', () => {
  it('allows reservations up to the cap and refuses the one that would cross it', async () => {
    const guard = createMemorySpendGuard(1)
    expect(await guard.reserve(0.6)).toBe(true)
    expect(await guard.reserve(0.4)).toBe(true)
    expect(await guard.reserve(0.01)).toBe(false)
  })

  it('frees headroom when the real cost settles below the reservation', async () => {
    const guard = createMemorySpendGuard(1)
    await guard.reserve(1)
    await guard.settle(1, 0.2)
    expect(await guard.reserve(0.8)).toBe(true)
  })
})
