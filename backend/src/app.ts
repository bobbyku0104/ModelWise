import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { reportRoutes } from './reports/reportRoutes'
import type { ReportStore } from './reports/reportStore'

export type AppOptions = {
  reports: ReportStore
  allowedOrigins: string[]
  /** Report saves allowed per IP per 10 minutes. */
  reportLimit?: number
}

const TEN_MINUTES = 10 * 60 * 1000

export function createApp({ reports, allowedOrigins, reportLimit = 30 }: AppOptions) {
  const app = express()

  // Render and Vercel sit in front of us as one proxy hop; this makes req.ip the real client IP.
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: allowedOrigins }))
  app.use(express.json({ limit: '50kb' }))

  const reportLimiter = rateLimit({
    windowMs: TEN_MINUTES,
    limit: reportLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many reports from this address. Try again in a few minutes.' },
  })

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })
  app.use('/api/reports', reportRoutes(reports, reportLimiter))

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
