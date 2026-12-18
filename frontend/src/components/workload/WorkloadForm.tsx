import { MAX_WORKLOAD_LINES, type WorkloadLine } from '@modelwise/engine'
import { useEffect, useState, type FormEvent } from 'react'
import { IntakeBox } from './IntakeBox'
import { WorkloadLineCard } from './WorkloadLineCard'
import { usePersistentState } from '../../hooks/usePersistentState'
import {
  exampleDrafts,
  lineToDraft,
  newLineDraft,
  restoreDrafts,
  validateDrafts,
  type LineDraft,
  type LineErrors,
} from '../../lib/draft'

const STORAGE_KEY = 'modelwise:workload:v1'

type Props = {
  onSubmit: (lines: WorkloadLine[]) => void
}

export function WorkloadForm({ onSubmit }: Props) {
  const [drafts, setDrafts] = usePersistentState(STORAGE_KEY, () => [newLineDraft(1)], restoreDrafts)
  const [errors, setErrors] = useState<Record<string, LineErrors>>({})
  const [failedSubmits, setFailedSubmits] = useState(0)

  useEffect(() => {
    if (failedSubmits > 0) document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [failedSubmits])

  function updateLine(id: string, patch: Partial<LineDraft>) {
    // Once the user edits a field it's theirs, so it's no longer marked as an AI guess.
    setDrafts((current) =>
      current.map((draft) =>
        draft.id === id
          ? { ...draft, ...patch, inferred: draft.inferred?.filter((field) => !(field in patch)) }
          : draft,
      ),
    )
    setErrors((current) => {
      const lineErrors = current[id]
      if (!lineErrors) return current
      const remaining = { ...lineErrors }
      for (const field of Object.keys(patch) as (keyof LineErrors)[]) delete remaining[field]
      return { ...current, [id]: remaining }
    })
  }

  function addLine() {
    setDrafts((current) => [...current, newLineDraft(current.length + 1)])
  }

  function removeLine(id: string) {
    setDrafts((current) => current.filter((draft) => draft.id !== id))
  }

  function loadExample() {
    setDrafts(exampleDrafts())
    setErrors({})
  }

  function applyIntake(lines: WorkloadLine[], inferred: Record<string, string[]>) {
    setDrafts(lines.map((line) => lineToDraft(line, inferred[line.id])))
    setErrors({})
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = validateDrafts(drafts)
    if (!result.ok) {
      setErrors(result.errors)
      setFailedSubmits((count) => count + 1)
      return
    }
    setErrors({})
    onSubmit(result.lines)
  }

  return (
    <div className="flex flex-col gap-8">
      <IntakeBox onExtracted={applyIntake} />
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Your workload</h2>
            <p className="text-sm text-muted">Add one line per use case. What you type here stays in this browser.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={loadExample}>
            Try an example
          </button>
        </div>
  
        {drafts.map((draft, index) => (
          <WorkloadLineCard
            key={draft.id}
            draft={draft}
            position={index + 1}
            errors={errors[draft.id]}
            canRemove={drafts.length > 1}
            onChange={(patch) => updateLine(draft.id, patch)}
            onRemove={() => removeLine(draft.id)}
          />
        ))}
  
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={addLine}
            disabled={drafts.length >= MAX_WORKLOAD_LINES}
          >
            + Add another workload
          </button>
          <button type="submit" className="btn btn-primary px-6">
            Calculate savings
          </button>
        </div>
      </form>
    </div>
  )
}
