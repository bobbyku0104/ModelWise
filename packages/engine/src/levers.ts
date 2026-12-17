import { pricesOn, type ModelPricing } from './pricing'
import { requestCost } from './tokenCost'
import { ASSUMPTIONS, type WorkloadLine } from './workload'

export type LeverSet = { caching: boolean; batch: boolean }

const TOKENS_PER_MILLION = 1_000_000

export function cachingApplies(model: ModelPricing, line: WorkloadLine): boolean {
  const prefixTokens = line.inputTokens * line.cachedPrefixShare
  return (
    model.cacheRead !== null &&
    prefixTokens >= ASSUMPTIONS.minCacheablePrefixTokens &&
    line.requestsPerMonth >= ASSUMPTIONS.minRequestsForCaching
  )
}

function cachedRequestCost(model: ModelPricing, line: WorkloadLine, date: string): number {
  const prices = pricesOn(model, date)
  const listCost = requestCost(prices, line.inputTokens, line.outputTokens)
  if (!cachingApplies(model, line) || prices.cacheRead === null || prices.cacheWrite === null) {
    return listCost
  }

  const { cacheHitRate } = ASSUMPTIONS
  const prefixTokens = line.inputTokens * line.cachedPrefixShare
  const uncachedTokens = line.inputTokens - prefixTokens
  const prefixPrice = cacheHitRate * prices.cacheRead + (1 - cacheHitRate) * prices.cacheWrite
  const cachedCost =
    (uncachedTokens * prices.input + prefixTokens * prefixPrice + line.outputTokens * prices.output) /
    TOKENS_PER_MILLION

  return Math.min(listCost, cachedCost)
}

/** Monthly cost of running a whole line on one model with the given levers switched on. */
export function modelMonthlyCost(model: ModelPricing, line: WorkloadLine, levers: LeverSet, date: string): number {
  const listCost = requestCost(pricesOn(model, date), line.inputTokens, line.outputTokens)
  const nonBatchCost = levers.caching ? cachedRequestCost(model, line, date) : listCost

  let batchCost = nonBatchCost
  if (levers.batch && model.batchDiscount > 0) {
    const keep = 1 - model.batchDiscount
    batchCost = model.batchStacksWithCache ? nonBatchCost * keep : Math.min(nonBatchCost, listCost * keep)
  }

  const batchShare = levers.batch ? line.batchableShare : 0
  const perRequest = (1 - batchShare) * nonBatchCost + batchShare * batchCost
  return line.requestsPerMonth * perRequest
}
