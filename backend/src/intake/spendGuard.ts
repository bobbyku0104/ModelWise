import type { PrismaClient } from '../generated/prisma/client'

/**
 * Enforces the hard daily cap on LLM spend. Before each call we reserve its worst-case cost;
 * if that would cross the cap, the call is refused. After the call we settle to the real cost.
 * Reserving up front means concurrent requests can't jointly overshoot the cap.
 */
export interface SpendGuard {
  reserve(costUsd: number): Promise<boolean>
  settle(reservedUsd: number, actualUsd: number): Promise<void>
}

const today = () => new Date().toISOString().slice(0, 10)

export function createMemorySpendGuard(dailyCapUsd: number): SpendGuard {
  const spentByDay = new Map<string, number>()
  return {
    async reserve(costUsd) {
      const spent = spentByDay.get(today()) ?? 0
      if (spent + costUsd > dailyCapUsd) return false
      spentByDay.set(today(), spent + costUsd)
      return true
    },
    async settle(reservedUsd, actualUsd) {
      spentByDay.set(today(), (spentByDay.get(today()) ?? 0) - reservedUsd + actualUsd)
    },
  }
}

export function createPrismaSpendGuard(prisma: PrismaClient, dailyCapUsd: number): SpendGuard {
  return {
    async reserve(costUsd) {
      // One atomic statement: insert today's row or add to it, but only while under the cap.
      const updated = await prisma.$executeRaw`
        INSERT INTO "LlmUsage" ("day", "spentUsd", "calls")
        VALUES (${today()}, ${costUsd}, 1)
        ON CONFLICT ("day") DO UPDATE
          SET "spentUsd" = "LlmUsage"."spentUsd" + EXCLUDED."spentUsd",
              "calls" = "LlmUsage"."calls" + 1
          WHERE "LlmUsage"."spentUsd" + EXCLUDED."spentUsd" <= ${dailyCapUsd}`
      return updated === 1
    },
    async settle(reservedUsd, actualUsd) {
      await prisma.llmUsage.update({
        where: { day: today() },
        data: { spentUsd: { increment: actualUsd - reservedUsd } },
      })
    },
  }
}
