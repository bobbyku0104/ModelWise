import { findModel } from '@modelwise/engine'
import { PrismaPg } from '@prisma/adapter-pg'
import { createApp } from './app'
import { loadConfig } from './config'
import { createResendMailer } from './email/mailer'
import { PrismaClient } from './generated/prisma/client'
import { INTAKE_MAX_OUTPUT_TOKENS, createOpenAIExtractor } from './intake/openaiExtractor'
import { createPrismaSpendGuard } from './intake/spendGuard'
import { createPrismaLeadStore } from './leads/leadStore'
import { createPrismaReportStore } from './reports/prismaReportStore'
import { renderOgImage } from './share/ogImage'
import { cachedAppHtml } from './share/shareRoutes'

const config = loadConfig()
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) })

const app = createApp({
  reports: createPrismaReportStore(prisma),
  leads: createPrismaLeadStore(prisma),
  mailer: config.resendApiKey ? createResendMailer(config.resendApiKey, config.emailFrom) : null,
  intake: {
    extractor: config.openaiApiKey ? createOpenAIExtractor(config.openaiApiKey, config.intakeModel) : null,
    guard: createPrismaSpendGuard(prisma, config.dailyCapUsd),
    price: findModel(config.intakeModel)!,
    maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
  },
  appUrl: config.appUrl,
  share: { loadAppHtml: cachedAppHtml(config.appUrl), renderImage: renderOgImage },
  allowedOrigins: config.allowedOrigins,
})

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`)
  console.log(config.openaiApiKey ? `AI intake on (${config.intakeModel}, cap $${config.dailyCapUsd}/day)` : 'AI intake off: no OPENAI_API_KEY')
  console.log(config.resendApiKey ? `Email on (from ${config.emailFrom})` : 'Email off: no RESEND_API_KEY')
})
