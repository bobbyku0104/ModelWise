import type { Lead } from '@modelwise/engine'
import type { PrismaClient } from '../generated/prisma/client'

export type NewLead = Omit<Lead, 'website'>

export interface LeadStore {
  create(lead: NewLead): Promise<{ id: string }>
}

export function createMemoryLeadStore(): LeadStore & { all: NewLead[] } {
  const all: NewLead[] = []
  return {
    all,
    async create(lead) {
      all.push(lead)
      return { id: String(all.length) }
    },
  }
}

export function createPrismaLeadStore(prisma: PrismaClient): LeadStore {
  return {
    async create(lead) {
      const row = await prisma.lead.create({ data: lead, select: { id: true } })
      return row
    },
  }
}
