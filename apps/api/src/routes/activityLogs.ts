import { Router, type IRouter } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireSuperAdmin } from '../middleware/auth.js'

const router: IRouter = Router()

router.get('/', requireSuperAdmin, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 250)
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType.trim() : ''

    const logs = await prisma.activityLog.findMany({
      where: entityType ? { entityType } : undefined,
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        performedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    res.json({
      logs: logs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        description: log.description,
        metadata: log.metadata,
        ipAddress: log.ipAddress || '127.0.0.1',
        performedBy: log.performedBy?.name || log.performedBy?.email || 'System CLI',
        performedByEmail: log.performedBy?.email || null,
        createdAt: log.createdAt.toISOString(),
        isRealDbRecord: true,
      })),
    })
  } catch (err) {
    console.error('[ActivityLogs] Failed to fetch logs:', err)
    res.status(500).json({ error: 'Failed to load activity logs.' })
  }
})

export default router
