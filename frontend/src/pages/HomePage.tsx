import { analyzeWorkload, type Report, type WorkloadLine } from '@modelwise/engine'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { WorkloadForm } from '../components/workload/WorkloadForm'

// Recharts is heavy, so the results view is only downloaded once there are results to show.
const ReportView = lazy(() => import('../components/report/ReportView'))

const today = () => new Date().toISOString().slice(0, 10)

type Result = { report: Report; lines: WorkloadLine[] }

export function HomePage() {
  const [result, setResult] = useState<Result | null>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!result) return
    resultsHeading.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    resultsHeading.current?.focus({ preventScroll: true })
  }, [result])

  function calculate(lines: WorkloadLine[]) {
    setResult({ report: analyzeWorkload(lines, today()), lines })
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
            <ReportView report={result.report} lines={result.lines} />
          </Suspense>
        </section>
      )}
    </main>
  )
}
