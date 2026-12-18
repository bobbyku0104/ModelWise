import type { Report, WorkloadLine } from '@modelwise/engine'
import type { PrismaClient } from '../generated/prisma/client'
import type { ReportStore } from './reportStore'

export function createPrismaReportStore(prisma: PrismaClient): ReportStore {
  return {
    async create({ id, lines, report }) {
      const row = await prisma.report.create({
        data: {
          id,
          lines,
          result: report,
          monthlySavings: report.totals.monthlySavings,
        },
      })
      return { id: row.id, createdAt: row.createdAt, lines, report }
    },

    async findById(id) {
      const row = await prisma.report.findUnique({ where: { id } })
      if (!row) return null
      // Written only by create() above after schema validation, so the shapes are known.
      return {
        id: row.id,
        createdAt: row.createdAt,
        lines: row.lines as WorkloadLine[],
        report: row.result as Report,
      }
    },
  }
}
