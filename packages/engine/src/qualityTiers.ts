export const TASK_TYPES = ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'] as const
export type TaskType = (typeof TASK_TYPES)[number]

export const QUALITY_REQUIREMENTS = ['frontier', 'good-enough', 'cheapest'] as const
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number]

export type QualityTier = 'frontier' | 'strong' | 'adequate'

type TierTable = Readonly<Record<string, QualityTier>>

// Sources and thresholds for every placement are in MODEL_TIERS.md.
// Models missing from a table have no public score that supports them for that task,
// so they are never recommended for it.

const GENERAL: TierTable = {
  'gpt-6.3-astra': 'frontier',
  'claude-fable-5-2': 'frontier',
  'claude-opus-5-5': 'frontier',
  'gemini-4-carbon': 'frontier',
  'gpt-6.2-sol': 'strong',
  'claude-sonnet-5-5': 'strong',
  'gemini-3.8-flash': 'strong',
  'deepseek-flash': 'strong',
  'deepseek-v4-pro': 'strong',
  'claude-haiku-5-5': 'strong',
  'gpt-6-luna': 'adequate',
  'mistral-large-4': 'adequate',
  'gemini-3.5-flash-lite': 'adequate',
}

const CODE: TierTable = {
  'gpt-6.3-astra': 'frontier',
  'claude-fable-5-2': 'frontier',
  'claude-opus-5-5': 'frontier',
  'claude-sonnet-5-5': 'frontier',
  'gemini-4-carbon': 'frontier',
  'gpt-6.2-sol': 'strong',
  'deepseek-flash': 'strong',
  'claude-haiku-5-5': 'adequate',
  'gpt-6-luna': 'adequate',
  'mistral-large-4': 'adequate',
  'gemini-3.8-flash': 'adequate',
}

const AGENTIC: TierTable = {
  'gpt-6.3-astra': 'frontier',
  'claude-fable-5-2': 'frontier',
  'claude-opus-5-5': 'frontier',
  'gemini-4-carbon': 'frontier',
  'gpt-6.2-sol': 'strong',
  'claude-sonnet-5-5': 'strong',
  'deepseek-flash': 'adequate',
  'claude-haiku-5-5': 'adequate',
}

export const QUALITY_TIERS: Readonly<Record<TaskType, TierTable>> = {
  chat: GENERAL,
  classification: GENERAL,
  summarisation: GENERAL,
  rag: GENERAL,
  code: CODE,
  agentic: AGENTIC,
}

const ACCEPTED_TIERS: Readonly<Record<QualityRequirement, QualityTier[]>> = {
  frontier: ['frontier'],
  'good-enough': ['frontier', 'strong'],
  cheapest: ['frontier', 'strong', 'adequate'],
}

export function qualityTier(modelId: string, task: TaskType): QualityTier | null {
  return QUALITY_TIERS[task][modelId] ?? null
}

export function meetsRequirement(modelId: string, task: TaskType, requirement: QualityRequirement): boolean {
  const tier = qualityTier(modelId, task)
  return tier !== null && ACCEPTED_TIERS[requirement].includes(tier)
}
