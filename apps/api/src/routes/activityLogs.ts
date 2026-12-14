import { Router, type IRouter } from 'express'
import { prisma } from '../lib/prisma.js'
import { requirePermission } from '../middleware/auth.js'

const router: IRouter = Router()

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

router.get('/', requirePermission('activity_logs', 'view'), async (req, res) => {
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

router.get('/export', requirePermission('activity_logs', 'export'), async (_req, res) => {
  try {
    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 1000,
      include: {
        performedBy: { select: { name: true, email: true } },
      },
    })

    const header = ['Timestamp', 'Action', 'Entity Type', 'Entity ID', 'Performed By', 'IP Address', 'Description']
    const rows = logs.map((log) => [
      log.createdAt.toISOString(),
      log.action,
      log.entityType,
      log.entityId || '',
      log.performedBy?.email || log.performedBy?.name || 'System CLI',
      log.ipAddress || '',
      log.description,
    ])
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="escapde-activity-logs.csv"')
    res.send(csv)
  } catch (err) {
    console.error('[ActivityLogs] Export error:', err)
    res.status(500).json({ error: 'Failed to export activity logs.' })
  }
})

export default router
