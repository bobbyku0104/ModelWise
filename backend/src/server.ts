import { PrismaPg } from '@prisma/adapter-pg'
import { createApp } from './app'
import { loadConfig } from './config'
import { PrismaClient } from './generated/prisma/client'
import { createPrismaReportStore } from './reports/prismaReportStore'

const config = loadConfig()
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) })

const app = createApp({
  reports: createPrismaReportStore(prisma),
  allowedOrigins: config.allowedOrigins,
})

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`)
})
