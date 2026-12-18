import { describe, expect, it } from 'vitest'
import type { ExtractedLine } from './intakeSchema'
import { runIntake, worstCaseCost, type Extractor, type IntakeDeps } from './intakeService'
import { createMemorySpendGuard } from './spendGuard'

const price = { input: 0.1, output: 0.5 }
const usage = { inputTokens: 1200, outputTokens: 300 }

const supportBot: ExtractedLine = {
  name: 'Support bot',
  modelId: 'gpt-4o',
  requestsPerMonth: 40_000,
  inputTokens: null,
  outputTokens: null,
  task: 'chat',
  requirement: 'good-enough',
  cachedPrefixShare: 0.6,
  batchableShare: 0,
  guessed: ['cachedPrefixShare', 'requirement'],
}

function deps(extractor: Extractor | null, capUsd = 4): IntakeDeps {
  return { extractor, guard: createMemorySpendGuard(capUsd), price, maxOutputTokens: 1500 }
}

const returning = (output: unknown): Extractor => async () => ({ output, usage })

describe('runIntake', () => {
  it('turns valid model output into workload lines and marks guessed fields', async () => {
    const result = await runIntake('Support bot on GPT-4o, 40k chats a month', deps(returning({ lines: [supportBot], notes: '' })))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const [line] = result.lines
    expect(line).toMatchObject({ modelId: 'gpt-4o', requestsPerMonth: 40_000, inputTokens: 1500, outputTokens: 300 })
    expect(result.inferred[line!.id]).toEqual(
      expect.arrayContaining(['cachedPrefixShare', 'requirement', 'inputTokens', 'outputTokens']),
    )
    expect(result.inferred[line!.id]).not.toContain('requestsPerMonth')
  })

  it('falls back when the model output does not match the schema', async () => {
    const result = await runIntake('Support bot on GPT-4o', deps(returning({ lines: [{ name: 'x' }] })))
    expect(result).toEqual({ ok: false, reason: 'invalid' })
  })

  it('falls back when values break the workload rules, e.g. a share above 100%', async () => {
    const bad = { ...supportBot, cachedPrefixShare: 60 }
    const result = await runIntake('Support bot on GPT-4o', deps(returning({ lines: [bad], notes: '' })))
    expect(result).toEqual({ ok: false, reason: 'invalid' })
  })

  it('reports an empty result when the text describes no workload', async () => {
    const result = await runIntake('What is the weather today?', deps(returning({ lines: [], notes: 'No workload' })))
    expect(result).toEqual({ ok: false, reason: 'empty' })
  })

  it('reports a timeout separately from other errors', async () => {
    const timingOut: Extractor = async () => {
      throw Object.assign(new Error('Request timed out.'), { name: 'APIConnectionTimeoutError' })
    }
    const failing: Extractor = async () => {
      throw new Error('500 from provider')
    }
    expect(await runIntake('Support bot on GPT-4o', deps(timingOut))).toEqual({ ok: false, reason: 'timeout' })
    expect(await runIntake('Support bot on GPT-4o', deps(failing))).toEqual({ ok: false, reason: 'error' })
  })

  it('is disabled without an API key and never calls the model', async () => {
    expect(await runIntake('Support bot on GPT-4o', deps(null))).toEqual({ ok: false, reason: 'disabled' })
  })

  it('refuses calls once the daily spend cap would be crossed', async () => {
    let calls = 0
    const counting: Extractor = async () => {
      calls += 1
      throw new Error('fail so the full reservation stays counted')
    }
    const oneCallCap = worstCaseCost('Support bot on GPT-4o', { price, maxOutputTokens: 1500 }) * 1.5
    const capped = deps(counting, oneCallCap)

    expect(await runIntake('Support bot on GPT-4o', capped)).toEqual({ ok: false, reason: 'error' })
    expect(await runIntake('Support bot on GPT-4o', capped)).toEqual({ ok: false, reason: 'budget' })
    expect(calls).toBe(1)
  })
})

describe('worstCaseCost', () => {
  it('stays far below the daily cap for the longest allowed description', () => {
    const cost = worstCaseCost('x'.repeat(2000), { price, maxOutputTokens: 1500 })
    expect(cost).toBeLessThan(0.01)
  })
})
