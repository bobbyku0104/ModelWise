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
import { shareRoutes, type ShareDeps } from './share/shareRoutes'

export type AppOptions = {
  reports: ReportStore
  leads: LeadStore
  mailer: Mailer | null
  intake: IntakeDeps
  /** Public frontend URL, used for links in emails and share pages. */
  appUrl: string
  allowedOrigins: string[]
  share: Omit<ShareDeps, 'reports' | 'appUrl'>
  /** Requests allowed per IP per 10 minutes. */
  limits?: { reports?: number; intake?: number; leads?: number; share?: number }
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

export function createApp({ reports, leads, mailer, intake, appUrl, allowedOrigins, share: shareOptions, limits = {} }: AppOptions) {
  const app = express()
  const share = { ...shareOptions, reports, appUrl }

  // Render and Vercel sit in front of us as one proxy hop; this makes req.ip the real client IP.
  app.set('trust proxy', 1)

  // Share pages are the frontend app itself (served through Vercel), so they get the same headers as the
  // rest of the app: no strict CSP, and no opener/agent-cluster isolation, which would make the browser
  // switch processes when navigating from the home page (and breaks Lighthouse with NO_NAVSTART).
  app.use(
    ['/r', '/og'],
    helmet({
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: false,
      originAgentCluster: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
    // Generous: these requests arrive through Vercel's proxy, so many visitors can share one IP.
    limiter(limits.share ?? 600,'Too many requests from this address. Try again in a few minutes.'),
  )
  app.use(shareRoutes(share))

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
