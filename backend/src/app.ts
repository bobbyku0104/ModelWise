import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { intakeRoutes } from './intake/intakeRoutes'
import type { Mailer } from './email/mailer'
import type { IntakeDeps } from './intake/intakeService'
import { leadRoutes } from './leads/leadRoutes'
import type { LeadStore } from './leads/leadStore'
import { reportRoutes } from './reports/reportRoutes'
import type { ReportStore } from './reports/reportStore'

export type AppOptions = {
  reports: ReportStore
  leads: LeadStore
  mailer: Mailer | null
  intake: IntakeDeps
  /** Public frontend URL, used for links in emails. */
  appUrl: string
  allowedOrigins: string[]
  /** Requests allowed per IP per 10 minutes. */
  limits?: { reports?: number; intake?: number; leads?: number }
}

const TEN_MINUTES = 10 * 60 * 1000

function limiter(limit: number, message: string) {
  return rateLimit({
    windowMs: TEN_MINUTES,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { ok: false, reason: 'rate-limited', error: message },
  })
}

export function createApp({ reports, leads, mailer, intake, appUrl, allowedOrigins, limits = {} }: AppOptions) {
  const app = express()

  // Render and Vercel sit in front of us as one proxy hop; this makes req.ip the real client IP.
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: allowedOrigins }))
  app.use(express.json({ limit: '50kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })
  app.use(
    '/api/reports',
    reportRoutes(reports, limiter(limits.reports ?? 30, 'Too many reports from this address. Try again in a few minutes.')),
  )
  app.use(
    '/api/intake',
    intakeRoutes(intake, limiter(limits.intake ?? 5, 'Too many descriptions from this address. Use the form, or try again in a few minutes.')),
  )
  app.use(
    '/api/leads',
    leadRoutes({ leads, reports, mailer, appUrl }, limiter(limits.leads ?? 5, 'Too many requests from this address. Try again in a few minutes.')),
  )

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = typeof error?.status === 'number' && error.status < 500 ? error.status : 500
    if (status === 500) console.error(error)
    res.status(status).json({ error: status === 500 ? 'Something went wrong' : error.message })
  }
  app.use(handleError)

  return app
}
