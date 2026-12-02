import type { Prisma } from '@prisma/client'
import { prisma } from './prisma.js'

interface RecordActivityInput {
  action: string
  entityType: string
  entityId?: string | null
  description: string
  metadata?: Prisma.InputJsonValue
  ipAddress?: string | null
  performedById?: string | null
}

export async function recordActivityLog(input: RecordActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        description: input.description,
        metadata: input.metadata ?? undefined,
        ipAddress: input.ipAddress ?? null,
        performedById: input.performedById ?? null,
      },
    })
  } catch (err) {
    console.error('[ActivityLog] Failed to record audit entry:', err)
  }
}
