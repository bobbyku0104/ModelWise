import { MODELS, QUALITY_REQUIREMENTS, TASK_TYPES } from '@modelwise/engine'
import { z } from 'zod'

export const MAX_DESCRIPTION_LENGTH = 2000

/** Fields the model can leave out or guess. The form highlights these for review. */
export const GUESSABLE_FIELDS = [
  'modelId',
  'requestsPerMonth',
  'inputTokens',
  'outputTokens',
  'task',
  'requirement',
  'cachedPrefixShare',
  'batchableShare',
] as const
export type GuessableField = (typeof GUESSABLE_FIELDS)[number]

const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]]

/**
 * What we ask the LLM to return. OpenAI strict mode needs every key present,
 * so "not mentioned" is null rather than a missing key.
 */
export const extractedLineSchema = z.object({
  name: z.string().describe('Short label for this use case, e.g. "Support bot"'),
  modelId: z.enum(MODEL_IDS).nullable().describe('Closest model id from the list, or null if no model is mentioned'),
  requestsPerMonth: z.number().nullable().describe('Requests per month, or null if not stated'),
  inputTokens: z.number().nullable().describe('Average input tokens per request, or null if not stated'),
  outputTokens: z.number().nullable().describe('Average output tokens per request, or null if not stated'),
  task: z.enum(TASK_TYPES),
  requirement: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: z.number().nullable().describe('0-1 share of input that repeats every request, or null'),
  batchableShare: z.number().nullable().describe('0-1 share of requests that can wait 24 hours, or null'),
  guessed: z.array(z.enum(GUESSABLE_FIELDS)).describe('Fields you filled from vague wording rather than a stated value'),
})

export const intakeOutputSchema = z.object({
  lines: z.array(extractedLineSchema),
  notes: z.string().describe('One short sentence on anything ambiguous, or an empty string'),
})

export type ExtractedLine = z.infer<typeof extractedLineSchema>
export type IntakeOutput = z.infer<typeof intakeOutputSchema>

export const intakeRequestSchema = z.object({
  description: z.string().trim().min(10, 'Describe your workload in a sentence or two').max(MAX_DESCRIPTION_LENGTH),
})
