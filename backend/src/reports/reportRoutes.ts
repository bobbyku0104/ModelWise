import { analyzeWorkload, workloadSchema } from '@modelwise/engine'
import { Router, type RequestHandler } from 'express'
import { z } from 'zod'
import { REPORT_ID_PATTERN, newReportId, type ReportStore } from './reportStore'

const createReportBody = z.object({ lines: workloadSchema })

const today = () => new Date().toISOString().slice(0, 10)

export function reportRoutes(store: ReportStore, createLimiter: RequestHandler): Router {
  const router = Router()

  router.post('/', createLimiter, async (req, res) => {
    const parsed = createReportBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid workload', issues: parsed.error.issues })
      return
    }

    // Recompute on the server: a shared report must never show numbers the browser made up.
    const report = analyzeWorkload(parsed.data.lines, today())
    const stored = await store.create({ id: newReportId(), lines: parsed.data.lines, report })
    res.status(201).json({ id: stored.id, report: stored.report })
  })

  router.get('/:id', async (req, res) => {
    const { id } = req.params
    if (!REPORT_ID_PATTERN.test(id)) {
      res.status(404).json({ error: 'Report not found' })
      return
    }
    const stored = await store.findById(id)
    if (!stored) {
      res.status(404).json({ error: 'Report not found' })
      return
    }
    res.json({ id: stored.id, createdAt: stored.createdAt, lines: stored.lines, report: stored.report })
  })

  return router
}
