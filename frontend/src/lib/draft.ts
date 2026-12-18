import {
  workloadLineSchema,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from '@modelwise/engine'

/** What the form holds: numbers stay as typed text until the user submits. */
export type LineDraft = {
  id: string
  name: string
  modelId: string
  requestsPerMonth: string
  inputTokens: string
  outputTokens: string
  task: TaskType
  requirement: QualityRequirement
  prefixPercent: string
  batchPercent: string
  alreadyCaching: boolean
  alreadyBatching: boolean
  /** Fields the AI intake estimated rather than read from the description. */
  inferred?: DraftField[]
}

export type DraftField = Exclude<keyof LineDraft, 'inferred'>
export type LineErrors = Partial<Record<DraftField, string>>

export type DraftResult =
  | { ok: true; lines: WorkloadLine[] }
  | { ok: false; errors: Record<string, LineErrors> }

const SCHEMA_TO_DRAFT_FIELD: Partial<Record<keyof WorkloadLine, DraftField>> = {
  cachedPrefixShare: 'prefixPercent',
  batchableShare: 'batchPercent',
}

export function newLineDraft(position: number): LineDraft {
  return {
    id: crypto.randomUUID(),
    name: `Workload ${position}`,
    modelId: 'gpt-4o',
    requestsPerMonth: '',
    inputTokens: '',
    outputTokens: '',
    task: 'chat',
    requirement: 'good-enough',
    prefixPercent: '0',
    batchPercent: '0',
    alreadyCaching: false,
    alreadyBatching: false,
  }
}

/** The sample workload from the brief: a support bot plus a nightly ticket-tagging job. */
export function exampleDrafts(): LineDraft[] {
  return [
    {
      ...newLineDraft(1),
      name: 'Support bot',
      requestsPerMonth: '40k',
      inputTokens: '3,000',
      outputTokens: '300',
      prefixPercent: '70',
    },
    {
      ...newLineDraft(2),
      name: 'Nightly ticket tagging',
      requestsPerMonth: '200k',
      inputTokens: '800',
      outputTokens: '20',
      task: 'classification',
      requirement: 'cheapest',
      prefixPercent: '60',
      batchPercent: '100',
    },
  ]
}

const SUFFIXES: Record<string, number> = { k: 1_000, m: 1_000_000, b: 1_000_000_000 }

/** Parses "40000", "40,000", "40k" or "1.5m". Returns NaN for anything else, including empty input. */
export function parseAmount(text: string): number {
  const match = text.trim().toLowerCase().replace(/[,_\s]/g, '').match(/^(\d+(?:\.\d+)?)([kmb])?$/)
  if (!match) return Number.NaN
  const [, digits, suffix] = match
  return Math.round(Number(digits) * (suffix ? SUFFIXES[suffix]! : 1))
}

function parsePercent(text: string): number {
  const value = Number(text.trim().replace(/%$/, ''))
  return text.trim() === '' ? Number.NaN : value / 100
}

export function draftToLine(draft: LineDraft): unknown {
  return {
    id: draft.id,
    name: draft.name,
    modelId: draft.modelId,
    requestsPerMonth: parseAmount(draft.requestsPerMonth),
    inputTokens: parseAmount(draft.inputTokens),
    outputTokens: parseAmount(draft.outputTokens),
    task: draft.task,
    requirement: draft.requirement,
    cachedPrefixShare: parsePercent(draft.prefixPercent),
    batchableShare: parsePercent(draft.batchPercent),
    alreadyCaching: draft.alreadyCaching,
    alreadyBatching: draft.alreadyBatching,
  }
}

export function lineToDraft(line: WorkloadLine, inferredFields: string[] = []): LineDraft {
  const inferred = inferredFields.map(
    (field) => SCHEMA_TO_DRAFT_FIELD[field as keyof WorkloadLine] ?? (field as DraftField),
  )
  return {
    id: line.id,
    name: line.name,
    modelId: line.modelId,
    requestsPerMonth: String(line.requestsPerMonth),
    inputTokens: String(line.inputTokens),
    outputTokens: String(line.outputTokens),
    task: line.task,
    requirement: line.requirement,
    prefixPercent: String(Math.round(line.cachedPrefixShare * 100)),
    batchPercent: String(Math.round(line.batchableShare * 100)),
    alreadyCaching: line.alreadyCaching,
    alreadyBatching: line.alreadyBatching,
    inferred,
  }
}

export function validateDrafts(drafts: LineDraft[]): DraftResult {
  const lines: WorkloadLine[] = []
  const errors: Record<string, LineErrors> = {}

  for (const draft of drafts) {
    const result = workloadLineSchema.safeParse(draftToLine(draft))
    if (result.success) {
      lines.push(result.data)
      continue
    }
    const lineErrors: LineErrors = {}
    for (const issue of result.error.issues) {
      const schemaField = issue.path[0] as keyof WorkloadLine
      const field = SCHEMA_TO_DRAFT_FIELD[schemaField] ?? (schemaField as DraftField)
      lineErrors[field] ??= friendlyMessage(field, issue.code, issue.message)
    }
    errors[draft.id] = lineErrors
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, lines }
}

const PERCENT_FIELDS: DraftField[] = ['prefixPercent', 'batchPercent']

function friendlyMessage(field: DraftField, code: string, message: string): string {
  if (PERCENT_FIELDS.includes(field)) return 'Enter a percentage from 0 to 100'
  if (code === 'invalid_type') return 'Enter a number, like 40000 or 40k'
  return message
}

/** Loads saved drafts, tolerating missing or older fields. Returns null if nothing usable is stored. */
export function restoreDrafts(raw: unknown): LineDraft[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  return raw.map((item, index) => ({ ...newLineDraft(index + 1), ...(item as Partial<LineDraft>) }))
}
