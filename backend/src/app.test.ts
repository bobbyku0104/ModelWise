import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import { createMemorySpendGuard } from './intake/spendGuard'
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

function testApp(reportLimit?: number) {
  const intake = { extractor: null, guard: createMemorySpendGuard(4), price: { input: 0.1, output: 0.5 }, maxOutputTokens: 1500 }
  return createApp({ reports: createMemoryReportStore(), intake, allowedOrigins: ['http://localhost:5173'], limits: { reports: reportLimit } })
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
