import { lazy, Suspense, useEffect, useState } from 'react'
import { getReport, type SharedReport } from '../lib/api'

const ReportView = lazy(() => import('../components/report/ReportView'))

type State = { status: 'loading' } | { status: 'ready'; shared: SharedReport } | { status: 'not-found' } | { status: 'error' }

const dateFormat = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' })

function CheckYourOwn() {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h2 className="font-semibold">What should your LLM bill cost?</h2>
      <p className="mt-1 text-sm text-muted">Describe your own workload and get a report like this in under a minute.</p>
      <a href="/" className="btn btn-primary mt-4">
        Check your own bill
      </a>
    </section>
  )
}

export function SharedReportPage({ id }: { id: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    getReport(id).then((result) => {
      if (!active) return
      if (result === 'not-found') setState({ status: 'not-found' })
      else setState(result ? { status: 'ready', shared: result } : { status: 'error' })
    })
    return () => {
      active = false
    }
  }, [id])

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      {state.status === 'loading' && <p className="text-sm text-muted">Loading report…</p>}

      {(state.status === 'not-found' || state.status === 'error') && (
        <div className="flex flex-col gap-6">
          <h1 className="text-3xl font-semibold tracking-tight">
            {state.status === 'not-found' ? 'We couldn’t find this report.' : 'We couldn’t load this report.'}
          </h1>
          <p className="text-muted">
            {state.status === 'not-found'
              ? 'The link may be mistyped.'
              : 'Our server may be waking up. Refresh the page in a moment.'}
          </p>
          <CheckYourOwn />
        </div>
      )}

      {state.status === 'ready' && (
        <>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">LLM savings report</h1>
          <p className="mt-3 text-muted">
            Shared from ModelWise · created {dateFormat.format(new Date(state.shared.createdAt))}
          </p>
          <div className="mt-10">
            <Suspense fallback={<p className="text-sm text-muted">Loading report…</p>}>
              <ReportView report={state.shared.report} lines={state.shared.lines} shared>
                <CheckYourOwn />
              </ReportView>
            </Suspense>
          </div>
        </>
      )}
    </main>
  )
}
