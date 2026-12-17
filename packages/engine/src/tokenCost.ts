import type { PriceSet } from './pricing'

export type TokenPrice = Pick<PriceSet, 'input' | 'output'>

const TOKENS_PER_MILLION = 1_000_000

export function requestCost(price: TokenPrice, inputTokens: number, outputTokens: number): number {
  return (inputTokens * price.input + outputTokens * price.output) / TOKENS_PER_MILLION
}

export function monthlyCost(
  price: TokenPrice,
  requestsPerMonth: number,
  inputTokens: number,
  outputTokens: number,
): number {
  return requestsPerMonth * requestCost(price, inputTokens, outputTokens)
}
