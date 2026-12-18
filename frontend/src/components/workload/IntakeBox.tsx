import type { WorkloadLine } from '@modelwise/engine'
import { useState, type FormEvent } from 'react'
import { extractWorkload, type IntakeFailure } from '../../lib/api'

const MAX_LENGTH = 2000

const FAILURE_MESSAGES: Record<IntakeFailure, string> = {
  disabled: 'The AI helper is switched off right now. The form below takes about a minute.',
  budget: "The AI helper has reached today's usage limit. The form below works the same way.",
  timeout: 'That took too long, so we stopped waiting. Try again, or fill in the form below.',
  invalid: "We couldn't read that reliably, so we haven't changed your form. Please fill it in below.",
  empty: "We couldn't find an LLM workload in that. Try naming the model and what it does, or use the form.",
  error: "The AI helper isn't reachable right now. The form below works without it.",
  'rate-limited': "You've used the AI helper a lot in the last few minutes. The form below works without it.",
  'invalid-input': 'Describe your workload in a sentence or two.',
}

type Props = {
  onExtracted: (lines: WorkloadLine[], inferred: Record<string, string[]>) => void
}

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'done'; count: number; notes: string }
  | { kind: 'failed'; message: string }

export function IntakeBox({ onExtracted }: Props) {
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setStatus({ kind: 'loading' })
    const result = await extractWorkload(description)
    if (result.ok) {
      onExtracted(result.lines, result.inferred)
      setStatus({ kind: 'done', count: result.lines.length, notes: result.notes })
    } else {
      setStatus({ kind: 'failed', message: result.error ?? FAILURE_MESSAGES[result.reason] ?? FAILURE_MESSAGES.error })
    }
  }

  const loading = status.kind === 'loading'

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-line bg-surface p-4 sm:p-5">
      <label htmlFor="intake-description" className="font-semibold">
        Describe it in your own words
      </label>
      <p id="intake-hint" className="mt-1 text-sm text-muted">
        We'll fill in the form for you to check. Nothing is calculated until you review it. Your text is sent to
        OpenAI to read it and isn't stored.
      </p>
      <textarea
        id="intake-description"
        className="input mt-3 h-28 resize-y py-2 leading-relaxed"
        maxLength={MAX_LENGTH}
        value={description}
        aria-describedby="intake-hint intake-status"
        placeholder="We run a support bot on GPT-4o, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets."
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted">
          {description.length}/{MAX_LENGTH}
        </span>
        <button type="submit" className="btn btn-secondary" disabled={loading || description.trim().length < 10}>
          {loading ? 'Reading your description…' : 'Fill in the form for me'}
        </button>
      </div>

      <div id="intake-status" aria-live="polite" className="text-sm">
        {status.kind === 'done' && (
          <p className="mt-3 rounded-md bg-accent-soft px-3 py-2 text-accent-strong">
            Filled in {status.count} workload{status.count === 1 ? '' : 's'}. Check the fields marked "AI guess", then
            calculate.{status.notes && ` ${status.notes}`}
          </p>
        )}
        {status.kind === 'failed' && (
          <p className="mt-3 rounded-md bg-warn/10 px-3 py-2 text-warn">{status.message}</p>
        )}
      </div>
    </form>
  )
}
