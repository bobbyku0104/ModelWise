import type { WorkloadLine } from '@modelwise/engine'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

export type IntakeFailure = 'disabled' | 'budget' | 'timeout' | 'invalid' | 'empty' | 'error' | 'rate-limited' | 'invalid-input'

export type IntakeResponse =
  | { ok: true; lines: WorkloadLine[]; inferred: Record<string, string[]>; notes: string }
  | { ok: false; reason: IntakeFailure; error?: string }

/** Never throws: any network problem becomes an "error" result so the UI can fall back to the form. */
export async function extractWorkload(description: string): Promise<IntakeResponse> {
  try {
    const res = await fetch(`${API_URL}/api/intake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
      // Server stops the model at 8s; this covers the round trip and a slow cold start.
      signal: AbortSignal.timeout(15_000),
    })
    const body = (await res.json()) as IntakeResponse
    return body && typeof body.ok === 'boolean' ? body : { ok: false, reason: 'error' }
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
    return { ok: false, reason: timedOut ? 'timeout' : 'error' }
  }
}
