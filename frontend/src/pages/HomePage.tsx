import { analyzeWorkload, type Report } from '@modelwise/engine'
import { useState } from 'react'
import { WorkloadForm } from '../components/workload/WorkloadForm'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const today = () => new Date().toISOString().slice(0, 10)

export function HomePage() {
  const [report, setReport] = useState<Report | null>(null)

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Find out what your LLM bill should cost.</h1>
      <p className="mt-3 max-w-xl text-muted">
        Describe your workload and see cheaper models, caching and batch savings in under a minute.
      </p>

      <div className="mt-10">
        <WorkloadForm onSubmit={(lines) => setReport(analyzeWorkload(lines, today()))} />
      </div>

      {/* Temporary summary until the results page is built in the next stage. */}
      {report && (
        <section aria-live="polite" className="mt-8 rounded-lg border border-line bg-surface p-5 text-sm">
          <p>Current: {usd.format(report.totals.currentMonthly)}/mo</p>
          <p>Optimised: {usd.format(report.totals.optimisedMonthly)}/mo</p>
          <p className="font-semibold">Annual savings: {usd.format(report.totals.annualSavings)}</p>
        </section>
      )}
    </main>
  )
}
