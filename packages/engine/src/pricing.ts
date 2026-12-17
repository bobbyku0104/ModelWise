export type ProviderId = 'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'groq'

export type ModelTier = 'flagship' | 'mid' | 'small'

export type PriceSet = {
  input: number
  output: number
  /** null when the provider offers no prompt caching for this model */
  cacheRead: number | null
  cacheWrite: number | null
}

export type ModelPricing = PriceSet & {
  id: string
  name: string
  provider: ProviderId
  tier: ModelTier
  /** Older models users may still run today. Selectable as "current", never recommended. */
  legacy: boolean
  /** Fraction off list price for batch requests (0.5 = 50% off). 0 means no batch API. */
  batchDiscount: number
  batchStacksWithCache: boolean
  /** Prompts longer than this are billed at higher long-context rates we don't model. */
  standardPromptLimit?: number
  /** A published future price change, applied from the given date. */
  priceChange?: PriceSet & { effectiveFrom: string }
  sourceUrl: string
  checkedOn: string
}

export type Provider = {
  id: ProviderId
  name: string
  pricingUrl: string
}

export const PRICES_CHECKED_ON = '2026-12-17'

export const PROVIDERS: Provider[] = [
  { id: 'openai', name: 'OpenAI', pricingUrl: 'https://developers.openai.com/api/docs/pricing' },
  { id: 'anthropic', name: 'Anthropic', pricingUrl: 'https://platform.claude.com/docs/en/about-claude/pricing' },
  { id: 'google', name: 'Google Gemini', pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing' },
  { id: 'mistral', name: 'Mistral', pricingUrl: 'https://docs.mistral.ai/inference/pricing' },
  { id: 'deepseek', name: 'DeepSeek', pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing' },
  { id: 'groq', name: 'Groq (open-weight)', pricingUrl: 'https://console.groq.com/docs/models' },
]

const sourceFor = (provider: ProviderId) => PROVIDERS.find((p) => p.id === provider)!.pricingUrl

type ModelInput = Omit<ModelPricing, 'sourceUrl' | 'checkedOn' | 'legacy'> & { legacy?: boolean }

function model(entry: ModelInput): ModelPricing {
  return { legacy: false, sourceUrl: sourceFor(entry.provider), checkedOn: PRICES_CHECKED_ON, ...entry }
}

export const MODELS: ModelPricing[] = [
  // OpenAI — cache writes cost 1.25x input on GPT-5.6 and later (default 30-minute TTL);
  // earlier models have no write charge.
  model({ id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra', provider: 'openai', tier: 'flagship', input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10, batchDiscount: 0.5, batchStacksWithCache: true, standardPromptLimit: 272_000 }),
  model({ id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol', provider: 'openai', tier: 'mid', input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchDiscount: 0.5, batchStacksWithCache: true, standardPromptLimit: 272_000 }),
  model({ id: 'gpt-6-luna', name: 'GPT-6 Luna', provider: 'openai', tier: 'small', input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchDiscount: 0.5, batchStacksWithCache: true, standardPromptLimit: 272_000 }),
  model({ id: 'gpt-5.4', name: 'GPT-5.4', provider: 'openai', tier: 'flagship', legacy: true, input: 2.5, output: 15, cacheRead: 0.25, cacheWrite: 2.5, batchDiscount: 0.5, batchStacksWithCache: true, standardPromptLimit: 272_000 }),
  model({ id: 'gpt-5.4-mini', name: 'GPT-5.4 mini', provider: 'openai', tier: 'small', legacy: true, input: 0.75, output: 4.5, cacheRead: 0.075, cacheWrite: 0.75, batchDiscount: 0.5, batchStacksWithCache: true }),
  model({ id: 'gpt-4.1', name: 'GPT-4.1', provider: 'openai', tier: 'flagship', legacy: true, input: 2, output: 8, cacheRead: 0.5, cacheWrite: 2, batchDiscount: 0.5, batchStacksWithCache: false }),
  model({ id: 'gpt-4.1-mini', name: 'GPT-4.1 mini', provider: 'openai', tier: 'small', legacy: true, input: 0.4, output: 1.6, cacheRead: 0.1, cacheWrite: 0.4, batchDiscount: 0.5, batchStacksWithCache: false }),
  model({ id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', tier: 'flagship', legacy: true, input: 2.5, output: 10, cacheRead: 1.25, cacheWrite: 2.5, batchDiscount: 0.5, batchStacksWithCache: false }),
  model({ id: 'gpt-4o-mini', name: 'GPT-4o mini', provider: 'openai', tier: 'small', legacy: true, input: 0.15, output: 0.6, cacheRead: 0.075, cacheWrite: 0.15, batchDiscount: 0.5, batchStacksWithCache: false }),

  // Anthropic — 5-minute cache writes at 1.25x input; batch is 50% off and stacks with caching.
  model({ id: 'claude-fable-5-2', name: 'Claude Fable 5.2', provider: 'anthropic', tier: 'flagship', input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10, batchDiscount: 0.5, batchStacksWithCache: true }),
  model({ id: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'anthropic', tier: 'flagship', input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, batchDiscount: 0.5, batchStacksWithCache: true }),
  model({ id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'anthropic', tier: 'mid', input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchDiscount: 0.5, batchStacksWithCache: true }),
  model({ id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'anthropic', tier: 'small', input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchDiscount: 0.5, batchStacksWithCache: true, standardPromptLimit: 100_000 }),
  model({ id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', provider: 'anthropic', tier: 'mid', legacy: true, input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75, batchDiscount: 0.5, batchStacksWithCache: true }),
  model({ id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', provider: 'anthropic', tier: 'small', legacy: true, input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25, batchDiscount: 0.5, batchStacksWithCache: true }),

  // Google — cache writes billed as normal input; hourly cache storage is not modelled
  // (see PRICING_SOURCES.md). Gemini 3.8 Flash doubles in price on 2027-01-01.
  model({ id: 'gemini-4-carbon', name: 'Gemini 4 Carbon', provider: 'google', tier: 'flagship', input: 4, output: 20, cacheRead: 0.2, cacheWrite: 4, batchDiscount: 0.5, batchStacksWithCache: true }),
  model({
    id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', provider: 'google', tier: 'mid', input: 0.75, output: 3.75, cacheRead: 0.075, cacheWrite: 0.75, batchDiscount: 0.5, batchStacksWithCache: true,
    priceChange: { effectiveFrom: '2027-01-01', input: 1.5, output: 7.5, cacheRead: 0.15, cacheWrite: 1.5 },
  }),
  model({ id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', provider: 'google', tier: 'small', input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3, batchDiscount: 0.5, batchStacksWithCache: true }),

  // Mistral — cached input only listed for Large 4; batch is 50% off.
  model({ id: 'mistral-large-4', name: 'Mistral Large 4', provider: 'mistral', tier: 'flagship', input: 0.7, output: 2.1, cacheRead: 0.07, cacheWrite: 0.7, batchDiscount: 0.5, batchStacksWithCache: false }),
  model({ id: 'mistral-small-4', name: 'Mistral Small 4', provider: 'mistral', tier: 'mid', input: 0.15, output: 0.6, cacheRead: null, cacheWrite: null, batchDiscount: 0.5, batchStacksWithCache: false }),
  model({ id: 'ministral-3-3b', name: 'Ministral 3 (3B)', provider: 'mistral', tier: 'small', input: 0.1, output: 0.1, cacheRead: null, cacheWrite: null, batchDiscount: 0.5, batchStacksWithCache: false }),

  // DeepSeek — peak (full list) prices; caching is automatic; no batch API. Only two models published.
  model({ id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', provider: 'deepseek', tier: 'flagship', input: 1.32, output: 3.96, cacheRead: 0.044, cacheWrite: 1.32, batchDiscount: 0, batchStacksWithCache: false }),
  model({ id: 'deepseek-flash', name: 'DeepSeek V4.1 Flash', provider: 'deepseek', tier: 'small', input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0.3, batchDiscount: 0, batchStacksWithCache: false }),

  // Groq — cached input is 50% off (gpt-oss only); batch is 50% off and does not stack with caching.
  model({ id: 'gpt-oss-120b', name: 'gpt-oss-120b (Groq)', provider: 'groq', tier: 'flagship', input: 0.33, output: 0.71, cacheRead: 0.165, cacheWrite: 0.33, batchDiscount: 0.5, batchStacksWithCache: false }),
  model({ id: 'qwen3.8-27b', name: 'Qwen3.8 27B (Groq)', provider: 'groq', tier: 'mid', input: 0.8, output: 4, cacheRead: null, cacheWrite: null, batchDiscount: 0, batchStacksWithCache: false }),
  model({ id: 'gpt-oss-20b', name: 'gpt-oss-20b (Groq)', provider: 'groq', tier: 'small', input: 0.17, output: 0.36, cacheRead: 0.085, cacheWrite: 0.17, batchDiscount: 0.5, batchStacksWithCache: false }),
]

export function findModel(id: string): ModelPricing | undefined {
  return MODELS.find((m) => m.id === id)
}

/** Returns the prices in effect on a given ISO date (YYYY-MM-DD). */
export function pricesOn(model: ModelPricing, isoDate: string): PriceSet {
  if (model.priceChange && isoDate >= model.priceChange.effectiveFrom) {
    const { input, output, cacheRead, cacheWrite } = model.priceChange
    return { input, output, cacheRead, cacheWrite }
  }
  return { input: model.input, output: model.output, cacheRead: model.cacheRead, cacheWrite: model.cacheWrite }
}
