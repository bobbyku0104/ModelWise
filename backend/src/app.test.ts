import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { EmailMessage, Mailer } from './email/mailer'
import { createMemorySpendGuard } from './intake/spendGuard'
import { createMemoryLeadStore } from './leads/leadStore'
import { createMemoryReportStore } from './reports/reportStore'

const line = {
  id: 'a',
  name: 'Support bot',
  modelId: 'gpt-4o',
  requestsPerMonth: 40_000,
  inputTokens: 3000,
  outputTokens: 300,
  task: 'chat',
  requirement: 'good-enough',
  cachedPrefixShare: 0.7,
  batchableShare: 0,
  alreadyCaching: false,
  alreadyBatching: false,
}

const noShare = { loadAppHtml: async () => '', renderImage: async () => Buffer.from('') }

function testApp(reportLimit?: number, mailer: Mailer | null = null) {
  const intake = { extractor: null, guard: createMemorySpendGuard(4), price: { input: 0.1, output: 0.5 }, maxOutputTokens: 1500 }
  return createApp({
    reports: createMemoryReportStore(),
    leads: createMemoryLeadStore(),
    mailer,
    intake,
    appUrl: 'https://modelwise.test',
    share: noShare,
    allowedOrigins: ['http://localhost:5173'],
    limits: { reports: reportLimit },
  })
}

function setup(mailerResult = true) {
  const sent: EmailMessage[] = []
  const leads = createMemoryLeadStore()
  const reports = createMemoryReportStore()
  const app = createApp({
    reports,
    leads,
    mailer: async (message) => {
      sent.push(message)
      return mailerResult
    },
    intake: { extractor: null, guard: createMemorySpendGuard(4), price: { input: 0.1, output: 0.5 }, maxOutputTokens: 1500 },
    appUrl: 'https://modelwise.test',
    share: noShare,
    allowedOrigins: ['http://localhost:5173'],
  })
  return { app, leads, sent }
}

async function savedReportId(app: ReturnType<typeof createApp>) {
  const res = await request(app).post('/api/reports').send({ lines: [line] })
  return res.body.id as string
}

describe('POST /api/reports', () => {
  it('saves a valid workload and returns the server-computed report', async () => {
    const res = await request(testApp()).post('/api/reports').send({ lines: [line] })
    expect(res.status).toBe(201)
    expect(res.body.id).toMatch(/^[A-Za-z0-9_-]{12}$/)
    expect(res.body.report.totals.currentMonthly).toBeCloseTo(420)
  })

  it('rejects a workload that fails the shared schema', async () => {
    const res = await request(testApp())
      .post('/api/reports')
      .send({ lines: [{ ...line, modelId: 'not-a-model' }] })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Invalid workload')
  })

  it('ignores any totals sent by the client and recomputes them', async () => {
    const res = await request(testApp())
      .post('/api/reports')
      .send({ lines: [line], report: { totals: { monthlySavings: 999_999 } } })
    expect(res.body.report.totals.monthlySavings).toBeLessThan(1000)
  })

  it('rate-limits report saves per IP', async () => {
    const app = testApp(2)
    await request(app).post('/api/reports').send({ lines: [line] })
    await request(app).post('/api/reports').send({ lines: [line] })
    const third = await request(app).post('/api/reports').send({ lines: [line] })
    expect(third.status).toBe(429)
  })

  it('rejects bodies over the size limit', async () => {
    const res = await request(testApp())
      .post('/api/reports')
      .send({ lines: [{ ...line, name: 'x'.repeat(60_000) }] })
    expect(res.status).toBe(413)
  })
})

describe('GET /api/reports/:id', () => {
  it('returns a saved report by id', async () => {
    const app = testApp()
    const created = await request(app).post('/api/reports').send({ lines: [line] })
    const res = await request(app).get(`/api/reports/${created.body.id}`)
    expect(res.status).toBe(200)
    expect(res.body.lines[0].name).toBe('Support bot')
  })

  it('returns 404 for unknown or malformed ids', async () => {
    const app = testApp()
    expect((await request(app).get('/api/reports/AAAAAAAAAAAA')).status).toBe(404)
    expect((await request(app).get('/api/reports/../../etc')).status).toBe(404)
  })
})

describe('POST /api/intake', () => {
  it('rejects descriptions over the length limit before calling the model', async () => {
    const res = await request(testApp()).post('/api/intake').send({ description: 'x'.repeat(2001) })
    expect(res.status).toBe(400)
  })

  it('returns a graceful fallback when the AI is switched off', async () => {
    const res = await request(testApp()).post('/api/intake').send({ description: 'Support bot on GPT-4o, 40k chats a month' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: false, reason: 'disabled' })
  })
})

describe('POST /api/leads', () => {
  it('saves the lead and emails a link to the report', async () => {
    const { app, leads, sent } = setup()
    const reportId = await savedReportId(app)
    const res = await request(app)
      .post('/api/leads')
      .send({ reportId, email: 'dev@example.com', company: 'Acme', wantsCall: true })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ ok: true, emailSent: true })
    expect(leads.all[0]).toMatchObject({ email: 'dev@example.com', company: 'Acme', wantsCall: true })
    expect(sent[0]?.to).toBe('dev@example.com')
    expect(sent[0]?.text).toContain(`https://modelwise.test/r/${reportId}`)
  })

  it('keeps the lead when the email provider fails', async () => {
    const { app, leads } = setup(false)
    const reportId = await savedReportId(app)
    const res = await request(app).post('/api/leads').send({ reportId, email: 'dev@example.com' })
    expect(res.body).toEqual({ ok: true, emailSent: false })
    expect(leads.all).toHaveLength(1)
  })

  it('silently drops submissions that fill the honeypot field', async () => {
    const { app, leads, sent } = setup()
    const reportId = await savedReportId(app)
    const res = await request(app).post('/api/leads').send({ reportId, email: 'bot@example.com', website: 'spam.example' })
    expect(res.status).toBe(201)
    expect(leads.all).toHaveLength(0)
    expect(sent).toHaveLength(0)
  })

  it('rejects an invalid email and an unknown report', async () => {
    const { app } = setup()
    expect((await request(app).post('/api/leads').send({ reportId: 'AAAAAAAAAAAA', email: 'nope' })).status).toBe(400)
    expect((await request(app).post('/api/leads').send({ reportId: 'AAAAAAAAAAAA', email: 'dev@example.com' })).status).toBe(404)
  })

  it('never puts contact details in the public report', async () => {
    const { app } = setup()
    const reportId = await savedReportId(app)
    await request(app).post('/api/leads').send({ reportId, email: 'dev@example.com', company: 'Acme Corp' })
    const publicReport = await request(app).get(`/api/reports/${reportId}`)
    expect(JSON.stringify(publicReport.body)).not.toMatch(/dev@example\.com|Acme Corp/)
  })
})
