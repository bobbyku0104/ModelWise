import type { QualityRequirement, TaskType } from './qualityTiers'

export type WorkloadLine = {
  id: string
  modelId: string
  requestsPerMonth: number
  inputTokens: number
  outputTokens: number
  task: TaskType
  requirement: QualityRequirement
  /** Share of input tokens that is a repeated prefix (system prompt, shared context), 0–1. */
  cachedPrefixShare: number
  /** Share of requests that can wait up to 24 hours, 0–1. */
  batchableShare: number
  alreadyCaching: boolean
  alreadyBatching: boolean
}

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
