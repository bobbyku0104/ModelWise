import { requestCost, workloadLineSchema, type TokenPrice, type WorkloadLine } from '@modelwise/engine'
import { randomUUID } from 'node:crypto'
import { DEFAULT_MODEL_ID, DEFAULT_REQUESTS_PER_MONTH, TASK_DEFAULTS } from './defaults'
import { intakeOutputSchema, type ExtractedLine, type GuessableField } from './intakeSchema'
import { SYSTEM_PROMPT } from './prompt'
import type { SpendGuard } from './spendGuard'

export type Extractor = (description: string) => Promise<{
  output: unknown
  usage: { inputTokens: number; outputTokens: number }
}>

export type IntakeFailure = 'disabled' | 'budget' | 'timeout' | 'invalid' | 'empty' | 'error'

export type IntakeResult =
  | { ok: true; lines: WorkloadLine[]; inferred: Record<string, GuessableField[]>; notes: string }
  | { ok: false; reason: IntakeFailure }

export type IntakeDeps = {
  extractor: Extractor | null
  guard: SpendGuard
  price: TokenPrice
  maxOutputTokens: number
}

/** Conservative token estimate: ~3 characters per token, plus message overhead. */
const estimateTokens = (text: string) => Math.ceil(text.length / 3) + 50

export function worstCaseCost(description: string, deps: Pick<IntakeDeps, 'price' | 'maxOutputTokens'>): number {
  return requestCost(deps.price, estimateTokens(SYSTEM_PROMPT + description), deps.maxOutputTokens)
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && /timeout|timed out|aborted/i.test(`${error.name} ${error.message}`)
}

/** Fills anything the model left as null with deterministic defaults, and records what was guessed. */
function toWorkloadLine(extracted: ExtractedLine): { line: WorkloadLine; guessed: GuessableField[] } {
  const guessed = new Set<GuessableField>(extracted.guessed)
  const defaults = TASK_DEFAULTS[extracted.task]

  function pick<T>(field: GuessableField, value: T | null, fallback: T): T {
    if (value !== null) return value
    guessed.add(field)
    return fallback
  }

  const line: WorkloadLine = {
    id: randomUUID(),
    name: extracted.name.trim().slice(0, 60) || 'Workload',
    modelId: pick('modelId', extracted.modelId, DEFAULT_MODEL_ID),
    requestsPerMonth: Math.round(pick('requestsPerMonth', extracted.requestsPerMonth, DEFAULT_REQUESTS_PER_MONTH)),
    inputTokens: Math.round(pick('inputTokens', extracted.inputTokens, defaults.inputTokens)),
    outputTokens: Math.round(pick('outputTokens', extracted.outputTokens, defaults.outputTokens)),
    task: extracted.task,
    requirement: extracted.requirement,
    cachedPrefixShare: pick('cachedPrefixShare', extracted.cachedPrefixShare, 0),
    batchableShare: pick('batchableShare', extracted.batchableShare, 0),
    alreadyCaching: false,
    alreadyBatching: false,
  }
  return { line, guessed: [...guessed] }
}

export async function runIntake(description: string, deps: IntakeDeps): Promise<IntakeResult> {
  if (!deps.extractor) return { ok: false, reason: 'disabled' }

  const reserved = worstCaseCost(description, deps)
  if (!(await deps.guard.reserve(reserved))) return { ok: false, reason: 'budget' }

  // If the call fails we can't know its real cost, so the full reservation stays counted.
  let actualCost = reserved
  try {
    const { output, usage } = await deps.extractor(description)
    actualCost = requestCost(deps.price, usage.inputTokens, usage.outputTokens)

    // Validate twice: the shape the model promised, then the same rules the manual form uses.
    const parsed = intakeOutputSchema.safeParse(output)
    if (!parsed.success) return { ok: false, reason: 'invalid' }
    if (parsed.data.lines.length === 0) return { ok: false, reason: 'empty' }

    const lines: WorkloadLine[] = []
    const inferred: Record<string, GuessableField[]> = {}
    for (const extracted of parsed.data.lines.slice(0, 10)) {
      const { line, guessed } = toWorkloadLine(extracted)
      if (!workloadLineSchema.safeParse(line).success) return { ok: false, reason: 'invalid' }
      lines.push(line)
      inferred[line.id] = guessed
    }
    return { ok: true, lines, inferred, notes: parsed.data.notes }
  } catch (error) {
    return { ok: false, reason: isTimeout(error) ? 'timeout' : 'error' }
  } finally {
    await deps.guard.settle(reserved, actualCost)
  }
}
