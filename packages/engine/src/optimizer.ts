import { modelMonthlyCost, type LeverSet } from './levers'
import { MODELS, findModel, type ModelPricing } from './pricing'
import { meetsRequirement, qualityTier, type QualityRequirement, type QualityTier, type TaskType } from './qualityTiers'
import { ASSUMPTIONS, type WorkloadLine } from './workload'

export type Plan =
  | { kind: 'stay'; model: ModelPricing }
  | { kind: 'switch'; model: ModelPricing }
  | { kind: 'route'; model: ModelPricing; routeTo: ModelPricing }

export type LeverSavings = {
  downgrade: number
  routing: number
  caching: number
  batch: number
  meterline: number
}

export type PlanOption = {
  label: string
  monthlyCost: number
  tier: QualityTier | null
  tradeoff: string
  recommended: boolean
}

export type LineResult = {
  lineId: string
  currentModel: ModelPricing
  plan: Plan
  currentCost: number
  optimisedCost: number
  withMeterlineCost: number
  savings: LeverSavings
  reason: string
  options: PlanOption[]
  warnings: string[]
}

export type Report = {
  pricingDate: string
  lines: LineResult[]
  totals: {
    currentMonthly: number
    optimisedMonthly: number
    withMeterlineMonthly: number
    monthlySavings: number
    annualSavings: number
    levers: LeverSavings
  }
}

export const TASK_LABELS: Record<TaskType, string> = {
  chat: 'chat',
  classification: 'classification and extraction',
  summarisation: 'summarisation',
  code: 'code generation',
  rag: 'RAG and Q&A',
  agentic: 'agentic work',
}

export const REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: 'must stay frontier',
  'good-enough': 'good enough is fine',
  cheapest: 'cheapest that works',
}

const ALL_LEVERS: LeverSet = { caching: true, batch: true }
const TIER_RANK: Record<QualityTier, number> = { adequate: 1, strong: 2, frontier: 3 }

function planCost(plan: Plan, line: WorkloadLine, levers: LeverSet, date: string): number {
  if (plan.kind !== 'route') return modelMonthlyCost(plan.model, line, levers, date)
  const share = ASSUMPTIONS.routingShare
  return (
    (1 - share) * modelMonthlyCost(plan.model, line, levers, date) +
    share * modelMonthlyCost(plan.routeTo, line, levers, date)
  )
}

function fitsPrompt(model: ModelPricing, line: WorkloadLine): boolean {
  return model.standardPromptLimit === undefined || line.inputTokens <= model.standardPromptLimit
}

function eligibleModels(line: WorkloadLine, current: ModelPricing, requirement: QualityRequirement) {
  return MODELS.filter(
    (m) => !m.legacy && m.id !== current.id && fitsPrompt(m, line) && meetsRequirement(m.id, line.task, requirement),
  )
}

function candidatePlans(line: WorkloadLine, current: ModelPricing, date: string): Plan[] {
  const plans: Plan[] = [{ kind: 'stay', model: current }]

  for (const model of eligibleModels(line, current, line.requirement)) {
    plans.push({ kind: 'switch', model })
  }

  // Routing sends easy requests to a model rated at least "strong" for the task.
  const routeTo = eligibleModels(line, current, 'good-enough')
    .map((model) => ({ model, cost: modelMonthlyCost(model, line, ALL_LEVERS, date) }))
    .sort((a, b) => a.cost - b.cost)[0]

  if (routeTo && routeTo.cost < modelMonthlyCost(current, line, ALL_LEVERS, date)) {
    plans.push({ kind: 'route', model: current, routeTo: routeTo.model })
  }

  return plans
}

const roundCents = (amount: number) => Math.round(amount * 100)

/** On a cost tie, the higher-quality option wins. Unrated models rank lowest. */
function tierRank(plan: Plan, task: TaskType): number {
  const tier = qualityTier(plan.model.id, task)
  return tier ? TIER_RANK[tier] : 0
}

function planLabel(plan: Plan): string {
  if (plan.kind === 'stay') return `Keep ${plan.model.name}`
  if (plan.kind === 'switch') return `Switch to ${plan.model.name}`
  return `Route ${ASSUMPTIONS.routingShare * 100}% to ${plan.routeTo.name}`
}

function tradeoff(plan: Plan, line: WorkloadLine, current: ModelPricing): string {
  if (plan.kind === 'stay') return 'No change to your model.'
  if (plan.kind === 'route') {
    return `Keeps ${current.name} for most traffic, but needs a router that can pick out easy requests.`
  }

  const tier = qualityTier(plan.model.id, line.task)
  const currentTier = qualityTier(current.id, line.task)
  let text: string
  if (!tier) text = 'Not rated for this task.'
  else if (!currentTier) text = `Rated ${tier} for ${TASK_LABELS[line.task]}.`
  else if (TIER_RANK[tier] < TIER_RANK[currentTier]) text = `Drops from ${currentTier} to ${tier} tier.`
  else if (TIER_RANK[tier] > TIER_RANK[currentTier]) text = `A higher tier than your current model.`
  else text = `Same ${tier} tier for ${TASK_LABELS[line.task]}.`

  if (line.cachedPrefixShare > 0 && plan.model.cacheRead === null) text += ' No prompt caching.'
  return text
}

function reason(plan: Plan, line: WorkloadLine, currentCost: number, optimisedCost: number): string {
  const task = TASK_LABELS[line.task]
  const bar = REQUIREMENT_LABELS[line.requirement]

  if (plan.kind === 'switch') {
    const percent = Math.round((1 - optimisedCost / currentCost) * 100)
    const check = qualityTier(line.modelId, line.task) === null ? ' Test it on a sample of your real prompts before switching.' : ''
    return `${plan.model.name} is rated ${qualityTier(plan.model.id, line.task)} for ${task}, which meets your "${bar}" bar, and costs ${percent}% less.${check}`
  }
  if (plan.kind === 'route') {
    return `No cheaper model meets your "${bar}" bar for ${task}, so keep ${plan.model.name} and send an assumed ${ASSUMPTIONS.routingShare * 100}% of easy requests to ${plan.routeTo.name}.`
  }
  if (optimisedCost < currentCost) {
    return `${plan.model.name} is already the cheapest fit for ${task}; the savings come from caching and batch pricing.`
  }
  return `${plan.model.name} is already the cheapest model that meets your bar, and caching or batch wouldn't change this bill.`
}

function warnings(line: WorkloadLine, current: ModelPricing, plan: Plan): string[] {
  const list: string[] = []
  if (current.provider === 'deepseek' || plan.model.provider === 'deepseek') {
    list.push('DeepSeek is priced at its peak rate; traffic outside peak hours costs half.')
  }
  if (current.standardPromptLimit !== undefined && line.inputTokens > current.standardPromptLimit) {
    list.push(
      `${current.name} bills prompts over ${current.standardPromptLimit.toLocaleString('en-US')} tokens at higher long-context rates, which aren't included here.`,
    )
  }
  return list
}

/**
 * Levers are applied in a fixed order and each one is measured against the cost left by the
 * previous step, so the savings always add up to the total and nothing is counted twice:
 * model choice (downgrade or routing) → prompt caching → batch → Meterline discount.
 * Levers the user already uses are applied from the start and never counted as savings.
 */
export function analyzeLine(line: WorkloadLine, date: string): LineResult {
  const current = findModel(line.modelId)
  if (!current) throw new Error(`Unknown model: ${line.modelId}`)

  const already: LeverSet = { caching: line.alreadyCaching, batch: line.alreadyBatching }
  const currentCost = modelMonthlyCost(current, line, already, date)

  const ranked = candidatePlans(line, current, date)
    .map((plan) => ({ plan, cost: planCost(plan, line, ALL_LEVERS, date) }))
    .sort((a, b) => roundCents(a.cost) - roundCents(b.cost) || tierRank(b.plan, line.task) - tierRank(a.plan, line.task))
  const plan = ranked[0]!.plan

  const afterModel = planCost(plan, line, already, date)
  const afterCaching = planCost(plan, line, { caching: true, batch: already.batch }, date)
  const optimisedCost = planCost(plan, line, ALL_LEVERS, date)
  const withMeterlineCost = optimisedCost * (1 - ASSUMPTIONS.meterlineDiscount)

  const modelChoiceSaving = currentCost - afterModel
  const savings: LeverSavings = {
    downgrade: plan.kind === 'switch' ? modelChoiceSaving : 0,
    routing: plan.kind === 'route' ? modelChoiceSaving : 0,
    caching: afterModel - afterCaching,
    batch: afterCaching - optimisedCost,
    meterline: optimisedCost - withMeterlineCost,
  }

  const options = ranked.slice(0, 3).map(({ plan: option, cost }) => ({
    label: planLabel(option),
    monthlyCost: cost,
    tier: qualityTier(option.model.id, line.task),
    tradeoff: tradeoff(option, line, current),
    recommended: option === plan,
  }))

  return {
    lineId: line.id,
    currentModel: current,
    plan,
    currentCost,
    optimisedCost,
    withMeterlineCost,
    savings,
    reason: reason(plan, line, currentCost, optimisedCost),
    options,
    warnings: warnings(line, current, plan),
  }
}

export function analyzeWorkload(lines: WorkloadLine[], date: string): Report {
  const results = lines.map((line) => analyzeLine(line, date))
  const sum = (pick: (r: LineResult) => number) => results.reduce((total, r) => total + pick(r), 0)

  const currentMonthly = sum((r) => r.currentCost)
  const optimisedMonthly = sum((r) => r.optimisedCost)

  return {
    pricingDate: date,
    lines: results,
    totals: {
      currentMonthly,
      optimisedMonthly,
      withMeterlineMonthly: sum((r) => r.withMeterlineCost),
      monthlySavings: currentMonthly - optimisedMonthly,
      annualSavings: (currentMonthly - optimisedMonthly) * 12,
      levers: {
        downgrade: sum((r) => r.savings.downgrade),
        routing: sum((r) => r.savings.routing),
        caching: sum((r) => r.savings.caching),
        batch: sum((r) => r.savings.batch),
        meterline: sum((r) => r.savings.meterline),
      },
    },
  }
}
