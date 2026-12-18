import type { ReactNode } from 'react'

export function GuessBadge() {
  return (
    <span className="rounded bg-warn/10 px-1.5 py-0.5 text-[11px] font-medium text-warn">
      <span className="sr-only">, </span>AI guess
    </span>
  )
}

type FieldProps = {
  id: string
  label: string
  hint?: string
  error?: string
  /** Marks a value the AI intake estimated, so the user knows to check it. */
  guessed?: boolean
  children: (describedBy: string | undefined) => ReactNode
}

/** Label, hint and error around any input, wired up with aria-describedby. */
export function Field({ id, label, hint, error, guessed, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
        {label}
        {guessed && <GuessBadge />}
      </label>
      {children(describedBy)}
      {error ? (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

type TextFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  error?: string
  guessed?: boolean
  placeholder?: string
  suffix?: string
  inputMode?: 'numeric' | 'decimal' | 'text' | 'email'
  type?: 'text' | 'email'
  autoComplete?: string
  maxLength?: number
}

export function TextField({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  guessed,
  placeholder,
  suffix,
  inputMode = 'text',
  type = 'text',
  autoComplete = 'off',
  maxLength,
}: TextFieldProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} guessed={guessed}>
      {(describedBy) => (
        <div className="relative">
          <input
            id={id}
            className={`input ${suffix ? 'pr-8' : ''} ${guessed ? 'border-warn/50 bg-warn/5' : ''}`}
            value={value}
            placeholder={placeholder}
            type={type}
            inputMode={inputMode}
            autoComplete={autoComplete}
            maxLength={maxLength}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(event) => onChange(event.target.value)}
          />
          {suffix && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
              {suffix}
            </span>
          )}
        </div>
      )}
    </Field>
  )
}
