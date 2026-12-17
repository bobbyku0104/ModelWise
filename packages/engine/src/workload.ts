import { z } from 'zod'
import { findModel } from './pricing'
import { QUALITY_REQUIREMENTS, TASK_TYPES } from './qualityTiers'

export const MAX_WORKLOAD_LINES = 10

export const workloadLineSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, 'Give this workload a name').max(60),
  modelId: z.string().refine((id) => findModel(id) !== undefined, 'Pick a model from the list'),
  requestsPerMonth: z.number().int().min(1, 'Must be at least 1').max(10_000_000_000),
  inputTokens: z.number().int().min(1, 'Must be at least 1').max(2_000_000),
  outputTokens: z.number().int().min(0, 'Cannot be negative').max(1_000_000),
  task: z.enum(TASK_TYPES),
  requirement: z.enum(QUALITY_REQUIREMENTS),
  /** Share of input tokens that is a repeated prefix (system prompt, shared context), 0–1. */
  cachedPrefixShare: z.number().min(0).max(1),
  /** Share of requests that can wait up to 24 hours, 0–1. */
  batchableShare: z.number().min(0).max(1),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
})

export const workloadSchema = z.array(workloadLineSchema).min(1).max(MAX_WORKLOAD_LINES)

export type WorkloadLine = z.infer<typeof workloadLineSchema>

export const ASSUMPTIONS = {
  /** Share of prefix reads that hit a warm cache. */
  cacheHitRate: 0.9,
  /** OpenAI's documented minimum cacheable prompt length; we apply it to every provider. */
  minCacheablePrefixTokens: 1024,
  /** Below one request every 5 minutes, short-lived caches expire between requests. */
  minRequestsForCaching: 8640,
  /** Share of requests assumed easy enough to route to a smaller model. */
  routingShare: 0.3,
  /** Meterline's committed-capacity discount off list price. */
  meterlineDiscount: 0.2,
} as const
