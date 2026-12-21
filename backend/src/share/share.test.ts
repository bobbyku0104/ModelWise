import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../app'
import { createMemorySpendGuard } from '../intake/spendGuard'
import { createMemoryLeadStore } from '../leads/leadStore'
import { createMemoryReportStore } from '../reports/reportStore'
import { renderOgImage } from './ogImage'

const APP_HTML = `<!doctype html><html><head><title>ModelWise</title><meta name="description" content="x" /></head><body><div id="root"></div></body></html>`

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

function setup(loadAppHtml = async () => APP_HTML) {
  return createApp({
    reports: createMemoryReportStore(),
    leads: createMemoryLeadStore(),
    mailer: null,
    intake: { extractor: null, guard: createMemorySpendGuard(4), price: { input: 0.1, output: 0.5 }, maxOutputTokens: 1500 },
    appUrl: 'https://modelwise.test',
    allowedOrigins: [],
    share: { loadAppHtml, renderImage: async () => Buffer.from('png') },
  })
}

async function sharedReport(app: ReturnType<typeof setup>) {
  const saved = await request(app).post('/api/reports').send({ lines: [line] })
  await request(app).post('/api/leads').send({ reportId: saved.body.id, email: 'dev@example.com', company: 'Acme Corp' })
  return saved.body.id as string
}

describe('share page', () => {
  it('serves the app with report-specific Open Graph and Twitter tags', async () => {
    const app = setup()
    const id = await sharedReport(app)
    const res = await request(app).get(`/r/${id}`)

    expect(res.status).toBe(200)
    expect(res.text).toContain('<div id="root"></div>')
    expect(res.text).toMatch(/<title>This team could save \$[\d,]+ a year on LLM APIs<\/title>/)
    expect(res.text).toContain(`<meta property="og:image" content="https://modelwise.test/og/${id}.png" />`)
    expect(res.text).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(res.text).not.toMatch(/dev@example\.com|Acme Corp/)
  })

  it('sends no isolation headers that would split it from the rest of the app', async () => {
    const res = await request(setup()).get('/r/AAAAAAAAAAAA')

    expect(res.headers['cross-origin-opener-policy']).toBeUndefined()
    expect(res.headers['origin-agent-cluster']).toBeUndefined()
    expect(res.headers['content-security-policy']).toBeUndefined()
  })

  it('returns 404 with generic tags for an unknown report', async () => {
    const res = await request(setup()).get('/r/AAAAAAAAAAAA')
    expect(res.status).toBe(404)
    expect(res.text).toContain('<title>ModelWise — LLM Cost Optimizer</title>')
    expect(res.text).not.toContain('og:image')
  })

  it('still serves tags when the app HTML cannot be fetched', async () => {
    const app = setup(async () => {
      throw new Error('down')
    })
    const id = await sharedReport(app)
    const res = await request(app).get(`/r/${id}`)
    expect(res.status).toBe(200)
    expect(res.text).toContain('og:title')
    expect(res.text).toContain('href="https://modelwise.test"')
  })

  it('serves an image only for a saved report', async () => {
    const app = setup()
    const id = await sharedReport(app)
    expect((await request(app).get(`/og/${id}.png`)).type).toBe('image/png')
    expect((await request(app).get('/og/AAAAAAAAAAAA.png')).status).toBe(404)
  })
})

describe('renderOgImage', () => {
  it('renders a 1200×630 PNG', async () => {
    const png = await renderOgImage({
      currentMonthly: 860,
      optimisedMonthly: 20,
      monthlySavings: 840,
      annualSavings: 10_080,
      levers: { downgrade: 0, routing: 0, caching: 0, batch: 0, meterline: 0 },
    } as Parameters<typeof renderOgImage>[0])
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect(png.readUInt32BE(16)).toBe(1200)
    expect(png.readUInt32BE(20)).toBe(630)
  }, 20_000)
})
