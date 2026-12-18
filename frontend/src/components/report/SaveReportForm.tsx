import { SPEND_BANDS, SPEND_BAND_LABELS, leadSchema, type Verdict } from '@modelwise/engine'
import { useState, type FormEvent } from 'react'
import { saveLead } from '../../lib/api'
import { Field, TextField } from '../form/Field'

export type SavedReport = { status: 'saving' } | { status: 'saved'; id: string } | { status: 'failed' }

type Props = {
  saved: SavedReport
  verdict: Verdict
  onRetrySave: () => void
}

const COPY: Record<Verdict, { title: string; body: string; button: string }> = {
  efficient: {
    title: 'Tell me when prices drop',
    body: "We'll email you a copy of this report, and again if a price change would save you money.",
    button: 'Email me',
  },
  savings: {
    title: 'Email me this report',
    body: 'Get a copy of the report and a link you can share with your team.',
    button: 'Email me the report',
  },
  'high-savings': {
    title: 'Email me this report',
    body: 'Get a copy of the report and a link you can share with your team. Tick the box if you would like a call about Meterline.',
    button: 'Email me the report',
  },
}

function ShareLink({ id }: { id: string }) {
  const url = `${window.location.origin}/r/${id}`
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mt-4 rounded-md bg-canvas p-3 text-sm">
      <p className="font-medium">Share link</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <a className="break-all text-accent underline underline-offset-2" href={url}>
          {url}
        </a>
        <button type="button" className="btn btn-ghost h-8 px-2" onClick={copy}>
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">The shared page shows the numbers only, never your email or company.</p>
    </div>
  )
}

export function SaveReportForm({ saved, verdict, onRetrySave }: Props) {
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [spendBand, setSpendBand] = useState('')
  const [wantsCall, setWantsCall] = useState(false)
  const [website, setWebsite] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<{ emailSent: boolean } | null>(null)
  const copy = COPY[verdict]

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saved.status !== 'saved') return
    const input = {
      reportId: saved.id,
      email,
      company,
      role,
      spendBand: spendBand || undefined,
      wantsCall: verdict === 'high-savings' && wantsCall,
      wantsPriceAlerts: verdict === 'efficient',
      website,
    }
    const parsed = leadSchema.safeParse(input)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.path[0] === 'email' ? 'Enter a valid email address.' : 'Please check your details.')
      return
    }
    setError(null)
    setSending(true)
    const result = await saveLead(parsed.data)
    setSending(false)
    if (result.ok) setDone({ emailSent: result.emailSent })
    else setError(result.error)
  }

  return (
    <section id="save-report" aria-labelledby="save-report-heading" className="scroll-mt-6 rounded-lg border border-line bg-surface p-5">
      <h2 id="save-report-heading" className="font-semibold">
        {copy.title}
      </h2>
      <p className="mt-1 text-sm text-muted">{copy.body}</p>

      {saved.status === 'saved' && <ShareLink id={saved.id} />}

      {done ? (
        <p role="status" className="mt-4 text-sm font-medium text-accent-strong">
          {done.emailSent
            ? `Sent. Check ${email} for your report.`
            : "Thanks, we've saved your details. We couldn't send the email right now, but we'll follow up."}
        </p>
      ) : saved.status === 'failed' ? (
        <div className="mt-4 text-sm">
          <p className="text-danger">We couldn't save the report to our server. Your results above are still correct.</p>
          <button type="button" className="btn btn-secondary mt-3" onClick={onRetrySave}>
            Try saving again
          </button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextField
              id="lead-email"
              label="Work email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={setEmail}
              error={error ?? undefined}
            />
          </div>
          <TextField id="lead-company" label="Company (optional)" autoComplete="organization" value={company} onChange={setCompany} maxLength={100} />
          <TextField id="lead-role" label="Role (optional)" autoComplete="organization-title" value={role} onChange={setRole} maxLength={100} />
          <Field id="lead-spend" label="Monthly LLM spend (optional)">
            {(describedBy) => (
              <select id="lead-spend" className="input" value={spendBand} onChange={(e) => setSpendBand(e.target.value)} aria-describedby={describedBy}>
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {SPEND_BAND_LABELS[band]}
                  </option>
                ))}
              </select>
            )}
          </Field>

          {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>

          {verdict === 'high-savings' && (
            <label className="flex items-start gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="mt-0.5 size-4 accent-accent" checked={wantsCall} onChange={(e) => setWantsCall(e.target.checked)} />
              Book a 20-minute call with a Meterline engineer
            </label>
          )}

          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary" disabled={sending || saved.status === 'saving'}>
              {sending ? 'Sending…' : saved.status === 'saving' ? 'Saving report…' : copy.button}
            </button>
            <p className="mt-2 text-xs text-muted">We only use your email for this report and the updates you ask for.</p>
          </div>
        </form>
      )}
    </section>
  )
}
