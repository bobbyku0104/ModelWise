import { analyzeWorkload, verdict, type Report, type WorkloadLine } from '@modelwise/engine'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { SaveReportForm, type SavedReport } from '../components/report/SaveReportForm'
import { WorkloadForm } from '../components/workload/WorkloadForm'
import { saveReport } from '../lib/api'

// Recharts is heavy, so the results view is only downloaded once there are results to show.
const ReportView = lazy(() => import('../components/report/ReportView'))

const today = () => new Date().toISOString().slice(0, 10)

type Result = { report: Report; lines: WorkloadLine[]; run: number }

export function HomePage() {
  const [result, setResult] = useState<Result | null>(null)
  const [saved, setSaved] = useState<SavedReport>({ status: 'saving' })
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const latestSave = useRef(0)

  useEffect(() => {
    if (!result) return
    resultsHeading.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    resultsHeading.current?.focus({ preventScroll: true })
  }, [result])

  // Results are computed in the browser, so they show even if the API is down.
  // Saving runs in the background and only matters for the email and share link.
  async function save(lines: WorkloadLine[]) {
    const attempt = ++latestSave.current
    setSaved({ status: 'saving' })
    const id = await saveReport(lines)
    if (attempt !== latestSave.current) return
    setSaved(id ? { status: 'saved', id } : { status: 'failed' })
  }

  function calculate(lines: WorkloadLine[]) {
    setResult((previous) => ({ report: analyzeWorkload(lines, today()), lines, run: (previous?.run ?? 0) + 1 }))
    void save(lines)
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Find out what your LLM bill should cost.</h1>
      <p className="mt-3 max-w-xl text-muted">
        Describe your workload and see cheaper models, caching and batch savings in under a minute.
      </p>

      <div className="mt-10">
        <WorkloadForm onSubmit={calculate} />
      </div>

      {result && (
        <section aria-labelledby="results-heading" className="mt-14 scroll-mt-6">
          <h2 id="results-heading" ref={resultsHeading} tabIndex={-1} className="mb-4 text-2xl font-semibold tracking-tight outline-none">
            Your savings report
          </h2>
          <Suspense fallback={<p className="text-sm text-muted">Loading your report…</p>}>
            <ReportView report={result.report} lines={result.lines}>
              {/* Keyed so a new calculation starts with a fresh form. */}
              <SaveReportForm
                key={result.run}
                saved={saved}
                verdict={verdict(result.report)}
                onRetrySave={() => void save(result.lines)}
              />
            </ReportView>
          </Suspense>
        </section>
      )}
    </main>
  )
}
