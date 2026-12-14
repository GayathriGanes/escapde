import { Router, type IRouter } from 'express'
import { z } from 'zod'
import { PublishingStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { requirePermission } from '../middleware/auth.js'
import { serializeDestination } from '../lib/serializers.js'
import { loadMediaMapForDestinations } from './destinations.js'

const router: IRouter = Router()

const destinationIdSchema = z.object({
  destinationId: z.string().min(1, 'Destination ID is required.'),
})

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1, 'At least one destination ID is required.'),
})

const visibilitySchema = z.object({
  homePageVisible: z.boolean(),
})

const limitSchema = z.object({
  limit: z.number().int().min(1, 'Display limit must be at least 1.').max(24, 'Display limit cannot exceed 24.'),
})

const baseInclude = {
  heroImage: true,
  createdBy: { select: { id: true, name: true, email: true } },
  updatedBy: { select: { id: true, name: true, email: true } },
  _count: { select: { packages: true } },
}

async function ensureSiteSettings() {
  return prisma.websiteSetting.upsert({
    where: { id: 'site-settings' },
    update: {},
    create: { id: 'site-settings' },
  })
}

router.get('/', requirePermission('destinations', 'view'), async (_req, res) => {
  try {
    const [settings, selected, eligible] = await Promise.all([
      ensureSiteSettings(),
      prisma.destination.findMany({
        where: { addToHomePage: true },
        include: baseInclude,
        orderBy: [{ homePageOrder: 'asc' }, { name: 'asc' }],
      }),
      prisma.destination.findMany({
        where: {
          status: PublishingStatus.PUBLISHED,
          addToHomePage: false,
        },
        include: baseInclude,
        orderBy: [{ name: 'asc' }],
      }),
    ])

    const mediaMap = await loadMediaMapForDestinations([...selected, ...eligible])

    res.json({
      limit: settings.homePageDestinationLimit,
      selectedDestinations: selected.map((d) => serializeDestination(d, mediaMap)),
      eligibleDestinations: eligible.map((d) => serializeDestination(d, mediaMap)),
    })
  } catch (err) {
    console.error('[HomepageDestinations] Load error:', err)
    res.status(500).json({ error: 'Failed to load homepage destinations configuration.' })
  }
})

router.post('/add', requirePermission('destinations', 'manage'), async (req, res) => {
  try {
    const parsed = destinationIdSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request.' })
      return
    }

    const dest = await prisma.destination.findUnique({ where: { id: parsed.data.destinationId } })
    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }
    if (dest.status !== PublishingStatus.PUBLISHED) {
      res.status(400).json({
        error: 'Only published destinations can be added to the Home Page section.',
      })
      return
    }

    const updated = await prisma.$transaction(async (tx) => {
      const agg = await tx.destination.aggregate({
        where: { addToHomePage: true },
        _max: { homePageOrder: true },
      })
      const nextOrder = dest.addToHomePage && dest.homePageOrder > 0
        ? dest.homePageOrder
        : (agg._max.homePageOrder ?? 0) + 1

      return tx.destination.update({
        where: { id: dest.id },
        data: {
          addToHomePage: true,
          featured: true,
          homePageVisible: true,
          homePageOrder: nextOrder,
          updatedById: req.adminUser!.id,
        },
        include: baseInclude,
      })
    })

    await recordActivityLog({
      action: 'HOMEPAGE_DESTINATION_ADDED',
      entityType: 'Destination',
      entityId: updated.id,
      description: `Added "${updated.name}" to Home Page Destinations at position #${updated.homePageOrder}.`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    const mediaMap = await loadMediaMapForDestinations([updated])
    res.json({ destination: serializeDestination(updated, mediaMap) })
  } catch (err) {
    console.error('[HomepageDestinations] Add error:', err)
    res.status(500).json({ error: 'Failed to add destination to homepage.' })
  }
})

router.post('/remove', requirePermission('destinations', 'manage'), async (req, res) => {
  try {
    const parsed = destinationIdSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request.' })
      return
    }

    const dest = await prisma.destination.findUnique({ where: { id: parsed.data.destinationId } })
    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    await prisma.$transaction(async (tx) => {
      await tx.destination.update({
        where: { id: dest.id },
        data: {
          addToHomePage: false,
          featured: false,
          homePageOrder: 0,
          updatedById: req.adminUser!.id,
        },
      })

      const remaining = await tx.destination.findMany({
        where: { addToHomePage: true },
        orderBy: [{ homePageOrder: 'asc' }, { name: 'asc' }],
        select: { id: true },
      })

      for (let i = 0; i < remaining.length; i++) {
        await tx.destination.update({
          where: { id: remaining[i].id },
          data: { homePageOrder: i + 1 },
        })
      }
    })

    await recordActivityLog({
      action: 'HOMEPAGE_DESTINATION_REMOVED',
      entityType: 'Destination',
      entityId: dest.id,
      description: `Removed "${dest.name}" from Home Page Destinations (publishing status "${dest.status}" preserved).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    res.json({ success: true, removedId: dest.id })
  } catch (err) {
    console.error('[HomepageDestinations] Remove error:', err)
    res.status(500).json({ error: 'Failed to remove destination from homepage.' })
  }
})

router.patch('/reorder', requirePermission('destinations', 'manage'), async (req, res) => {
  try {
    const parsed = reorderSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reorder payload.' })
      return
    }

    const uniqueIds = Array.from(new Set(parsed.data.orderedIds))
    await prisma.$transaction(
      uniqueIds.map((id, index) =>
        prisma.destination.updateMany({
          where: { id, addToHomePage: true },
          data: {
            homePageOrder: index + 1,
            updatedById: req.adminUser!.id,
          },
        }),
      ),
    )

    await recordActivityLog({
      action: 'HOMEPAGE_ORDER_CHANGED',
      entityType: 'Destination',
      description: `Reordered ${uniqueIds.length} Home Page Destinations.`,
      metadata: { orderedIds: uniqueIds },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    res.json({ success: true, orderedIds: uniqueIds })
  } catch (err) {
    console.error('[HomepageDestinations] Reorder error:', err)
    res.status(500).json({ error: 'Failed to save homepage destination order.' })
  }
})

router.patch('/:id/visibility', requirePermission('destinations', 'manage'), async (req, res) => {
  try {
    const parsed = visibilitySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'homePageVisible boolean is required.' })
      return
    }

    const dest = await prisma.destination.findUnique({ where: { id: req.params.id } })
    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    const updated = await prisma.destination.update({
      where: { id: dest.id },
      data: {
        homePageVisible: parsed.data.homePageVisible,
        updatedById: req.adminUser!.id,
      },
      include: baseInclude,
    })

    await recordActivityLog({
      action: 'HOMEPAGE_VISIBILITY_CHANGED',
      entityType: 'Destination',
      entityId: updated.id,
      description: `${updated.homePageVisible ? 'Enabled' : 'Disabled'} homepage visibility for "${updated.name}" (status remains ${updated.status}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    const mediaMap = await loadMediaMapForDestinations([updated])
    res.json({ destination: serializeDestination(updated, mediaMap) })
  } catch (err) {
    console.error('[HomepageDestinations] Visibility error:', err)
    res.status(500).json({ error: 'Failed to update homepage visibility.' })
  }
})

router.patch('/limit', requirePermission('destinations', 'manage'), async (req, res) => {
  try {
    const parsed = limitSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid display limit.' })
      return
    }

    const updated = await prisma.websiteSetting.upsert({
      where: { id: 'site-settings' },
      update: { homePageDestinationLimit: parsed.data.limit },
      create: { id: 'site-settings', homePageDestinationLimit: parsed.data.limit },
    })

    await recordActivityLog({
      action: 'HOMEPAGE_LIMIT_CHANGED',
      entityType: 'WebsiteSetting',
      entityId: updated.id,
      description: `Updated Home Page Destinations display limit to ${updated.homePageDestinationLimit}.`,
      metadata: { limit: updated.homePageDestinationLimit },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    res.json({ limit: updated.homePageDestinationLimit })
  } catch (err) {
    console.error('[HomepageDestinations] Limit error:', err)
    res.status(500).json({ error: 'Failed to update homepage destination display limit.' })
  }
})

export default router
