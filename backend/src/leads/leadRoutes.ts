import { leadSchema } from '@modelwise/engine'
import { Router, type RequestHandler } from 'express'
import { buildReportEmail } from '../email/reportEmail'
import type { Mailer } from '../email/mailer'
import type { ReportStore } from '../reports/reportStore'
import type { LeadStore } from './leadStore'

export type LeadDeps = {
  leads: LeadStore
  reports: ReportStore
  mailer: Mailer | null
  appUrl: string
}

export function leadRoutes({ leads, reports, mailer, appUrl }: LeadDeps, limiter: RequestHandler): Router {
  const router = Router()

  router.post('/', limiter, async (req, res) => {
    const parsed = leadSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid details' })
      return
    }
    const { website, ...lead } = parsed.data

    // A bot filled in the hidden field: pretend it worked so it doesn't learn to skip it.
    if (website) {
      res.status(201).json({ ok: true, emailSent: false })
      return
    }

    const stored = await reports.findById(lead.reportId)
    if (!stored) {
      res.status(404).json({ ok: false, error: 'Report not found' })
      return
    }

    // Save the lead first: a failed email must never lose it.
    await leads.create(lead)

    const emailSent = mailer
      ? await mailer(
          buildReportEmail({
            to: lead.email,
            reportId: lead.reportId,
            reportUrl: `${appUrl}/r/${lead.reportId}`,
            totals: stored.report.totals,
            wantsCall: lead.wantsCall,
            wantsPriceAlerts: lead.wantsPriceAlerts,
          }),
        )
      : false

    res.status(201).json({ ok: true, emailSent })
  })

  return router
}
