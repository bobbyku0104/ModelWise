import { randomBytes } from 'node:crypto'
import type { Report, WorkloadLine } from '@modelwise/engine'

export type StoredReport = {
  id: string
  createdAt: Date
  lines: WorkloadLine[]
  report: Report
}

export type NewReport = Omit<StoredReport, 'createdAt'>

/** Routes depend on this interface, so tests can use the in-memory version instead of Postgres. */
export interface ReportStore {
  create(report: NewReport): Promise<StoredReport>
  findById(id: string): Promise<StoredReport | null>
}

/** 12 URL-safe characters (72 bits): short enough to share, too many to guess. */
export function newReportId(): string {
  return randomBytes(9).toString('base64url')
}

export const REPORT_ID_PATTERN = /^[A-Za-z0-9_-]{12}$/

export function createMemoryReportStore(): ReportStore {
  const reports = new Map<string, StoredReport>()
  return {
    async create(report) {
      const stored = { ...report, createdAt: new Date() }
      reports.set(stored.id, stored)
      return stored
    },
    async findById(id) {
      return reports.get(id) ?? null
    },
  }
}
