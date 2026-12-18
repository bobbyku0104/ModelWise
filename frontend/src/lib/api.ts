import type { LeadInput, Report, WorkloadLine } from '@modelwise/engine'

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

async function postJson(path: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> } | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      // Generous: a free-tier API host can take ~30s to wake from sleep.
      signal: AbortSignal.timeout(45_000),
    })
    return { status: res.status, data: await res.json() }
  } catch {
    return null
  }
}

/** Saves the workload; the server recomputes the report. Returns the public report id, or null. */
export async function saveReport(lines: WorkloadLine[]): Promise<string | null> {
  const result = await postJson('/api/reports', { lines })
  return result?.status === 201 && typeof result.data.id === 'string' ? result.data.id : null
}

export type LeadResult = { ok: true; emailSent: boolean } | { ok: false; error: string }

export async function saveLead(lead: LeadInput): Promise<LeadResult> {
  const result = await postJson('/api/leads', lead)
  if (!result) return { ok: false, error: "We couldn't reach the server. Please try again in a moment." }
  if (result.status === 201) return { ok: true, emailSent: result.data.emailSent === true }
  return { ok: false, error: typeof result.data.error === 'string' ? result.data.error : 'Something went wrong. Please try again.' }
}

export type SharedReport = { id: string; createdAt: string; lines: WorkloadLine[]; report: Report }

/** Loads a saved report for the public share page. Returns 'not-found' or null on other failures. */
export async function getReport(id: string): Promise<SharedReport | 'not-found' | null> {
  try {
    const res = await fetch(`${API_URL}/api/reports/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(45_000) })
    if (res.status === 404) return 'not-found'
    return res.ok ? ((await res.json()) as SharedReport) : null
  } catch {
    return null
  }
}
