import {
  MODELS,
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  REQUIREMENT_LABELS,
  TASK_LABELS,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
} from '@modelwise/engine'
import { Field, GuessBadge, TextField } from '../form/Field'
import type { DraftField, LineDraft, LineErrors } from '../../lib/draft'

type Props = {
  draft: LineDraft
  position: number
  errors?: LineErrors
  canRemove: boolean
  onChange: (patch: Partial<LineDraft>) => void
  onRemove: () => void
}

const REQUIREMENT_HINTS: Record<QualityRequirement, string> = {
  frontier: 'Only top-tier models',
  'good-enough': 'Strong models are fine',
  cheapest: 'Anything that does the job',
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function WorkloadLineCard({ draft, position, errors = {}, canRemove, onChange, onRemove }: Props) {
  const id = (field: string) => `line-${draft.id}-${field}`
  const guessed = (field: DraftField) => draft.inferred?.includes(field) ?? false

  return (
    <section aria-labelledby={id('title')} className="rounded-lg border border-line bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 id={id('title')} className="text-sm font-semibold text-muted">
          Workload {position}
        </h3>
        {canRemove && (
          <button type="button" className="btn btn-ghost h-8 px-2" onClick={onRemove} aria-label={`Remove workload ${position}`}>
            Remove
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id={id('name')}
          label="Name"
          value={draft.name}
          error={errors.name}
          placeholder="Support bot"
          onChange={(name) => onChange({ name })}
        />

        <Field id={id('model')} label="Current model" error={errors.modelId} guessed={guessed('modelId')}>
          {(describedBy) => (
            <select
              id={id('model')}
              className="input"
              value={draft.modelId}
              aria-describedby={describedBy}
              onChange={(event) => onChange({ modelId: event.target.value })}
            >
              {PROVIDERS.map((provider) => (
                <optgroup key={provider.id} label={provider.name}>
                  {MODELS.filter((m) => m.provider === provider.id).map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                      {model.legacy ? ' (older)' : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}
        </Field>

        <Field id={id('task')} label="Task type" guessed={guessed('task')}>
          {() => (
            <select
              id={id('task')}
              className="input"
              value={draft.task}
              onChange={(event) => onChange({ task: event.target.value as TaskType })}
            >
              {TASK_TYPES.map((task) => (
                <option key={task} value={task}>
                  {capitalise(TASK_LABELS[task])}
                </option>
              ))}
            </select>
          )}
        </Field>

        <TextField
          id={id('requests')}
          label="Requests per month"
          value={draft.requestsPerMonth}
          error={errors.requestsPerMonth}
          guessed={guessed('requestsPerMonth')}
          placeholder="40k"
          inputMode="decimal"
          onChange={(requestsPerMonth) => onChange({ requestsPerMonth })}
        />

        <TextField
          id={id('input')}
          label="Avg input tokens"
          value={draft.inputTokens}
          error={errors.inputTokens}
          guessed={guessed('inputTokens')}
          hint="Prompt plus context. 1 token ≈ ¾ of a word."
          placeholder="2,000"
          inputMode="decimal"
          onChange={(inputTokens) => onChange({ inputTokens })}
        />

        <TextField
          id={id('output')}
          label="Avg output tokens"
          value={draft.outputTokens}
          error={errors.outputTokens}
          guessed={guessed('outputTokens')}
          hint="Length of each response."
          placeholder="300"
          inputMode="decimal"
          onChange={(outputTokens) => onChange({ outputTokens })}
        />

        <TextField
          id={id('prefix')}
          label="Repeated prefix"
          value={draft.prefixPercent}
          error={errors.prefixPercent}
          guessed={guessed('prefixPercent')}
          hint="Share of input that's the same every time (system prompt, docs)."
          suffix="%"
          inputMode="decimal"
          onChange={(prefixPercent) => onChange({ prefixPercent })}
        />

        <TextField
          id={id('batch')}
          label="Can wait 24 hours"
          value={draft.batchPercent}
          error={errors.batchPercent}
          guessed={guessed('batchPercent')}
          hint="Share of requests that aren't time-sensitive (nightly jobs, evals)."
          suffix="%"
          inputMode="decimal"
          onChange={(batchPercent) => onChange({ batchPercent })}
        />
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
          Quality requirement
          {guessed('requirement') && <GuessBadge />}
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {QUALITY_REQUIREMENTS.map((requirement) => (
            <label
              key={requirement}
              className="flex cursor-pointer flex-col rounded-md border border-line px-3 py-2 has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:ring-2 has-focus-visible:ring-accent/40"
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="radio"
                  className="accent-accent"
                  name={id('requirement')}
                  value={requirement}
                  checked={draft.requirement === requirement}
                  onChange={() => onChange({ requirement })}
                />
                {capitalise(REQUIREMENT_LABELS[requirement])}
              </span>
              <span className="pl-6 text-xs text-muted">{REQUIREMENT_HINTS[requirement]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium">Already using</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-accent"
              checked={draft.alreadyCaching}
              onChange={(event) => onChange({ alreadyCaching: event.target.checked })}
            />
            Prompt caching
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-accent"
              checked={draft.alreadyBatching}
              onChange={(event) => onChange({ alreadyBatching: event.target.checked })}
            />
            Batch API
          </label>
        </div>
      </fieldset>
    </section>
  )
}
