import OpenAI from 'openai'
import { zodTextFormat } from 'openai/helpers/zod'
import { intakeOutputSchema } from './intakeSchema'
import { SYSTEM_PROMPT } from './prompt'
import type { Extractor } from './intakeService'

export const INTAKE_TIMEOUT_MS = 8000
export const INTAKE_MAX_OUTPUT_TOKENS = 1500

export class IntakeRefusedError extends Error {}
export class IntakeIncompleteError extends Error {}

export function createOpenAIExtractor(apiKey: string, model: string): Extractor {
  // No retries: a retry doubles cost and latency, and the user has a manual form to fall back on.
  const client = new OpenAI({ apiKey, timeout: INTAKE_TIMEOUT_MS, maxRetries: 0 })

  return async (description) => {
    const response = await client.responses.parse({
      model,
      max_output_tokens: INTAKE_MAX_OUTPUT_TOKENS,
      store: false,
      input: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: description },
      ],
      text: { format: zodTextFormat(intakeOutputSchema, 'workload') },
    })

    if (response.status === 'incomplete') {
      throw new IntakeIncompleteError(response.incomplete_details?.reason ?? 'incomplete')
    }
    const message = response.output.find((item) => item.type === 'message')
    if (message?.type === 'message' && message.content.some((part) => part.type === 'refusal')) {
      throw new IntakeRefusedError('Model refused the request')
    }

    return {
      output: response.output_parsed,
      usage: {
        inputTokens: response.usage?.input_tokens ?? 0,
        outputTokens: response.usage?.output_tokens ?? 0,
      },
    }
  }
}
