import type { TaskType } from '@modelwise/engine'

/**
 * Used when the description doesn't state a value. These are deliberately round, typical
 * figures (see PROMPTS.md); every value filled from here is marked as a guess in the form.
 */
export const TASK_DEFAULTS: Record<TaskType, { inputTokens: number; outputTokens: number }> = {
  chat: { inputTokens: 1500, outputTokens: 300 },
  classification: { inputTokens: 600, outputTokens: 20 },
  summarisation: { inputTokens: 3000, outputTokens: 300 },
  code: { inputTokens: 3000, outputTokens: 800 },
  rag: { inputTokens: 4000, outputTokens: 400 },
  agentic: { inputTokens: 8000, outputTokens: 1000 },
}

export const DEFAULT_MODEL_ID = 'gpt-4o'
export const DEFAULT_REQUESTS_PER_MONTH = 10_000
