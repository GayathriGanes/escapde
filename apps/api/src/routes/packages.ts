import { Router, type IRouter } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireSuperAdmin } from '../middleware/auth.js'

const router: IRouter = Router()

router.get('/', requireSuperAdmin, async (_req, res) => {
  try {
    const packages = await prisma.package.findMany({
      orderBy: { title: 'asc' },
      include: {
        destination: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
        coverImage: true,
      },
    })

    res.json({
      packages: packages.map((pkg) => ({
        id: pkg.id,
        title: pkg.title,
        slug: pkg.slug,
        identifier: pkg.identifier,
        travelType: pkg.travelType.toLowerCase(),
        collection: pkg.collection.toLowerCase(),
        summary: pkg.summary,
        days: pkg.days,
        nights: pkg.nights,
        isEnquiryOnlyPrice: pkg.isEnquiryOnlyPrice,
        startingPrice: pkg.startingPrice ? Number(pkg.startingPrice) : 0,
        priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
        accommodationCategory: pkg.accommodationCategory.toLowerCase(),
        featured: pkg.featured,
        status: pkg.status,
        destinationId: pkg.destinationId,
        destinationName: pkg.destination?.name ?? null,
        destination: pkg.destination,
        coverImageId: pkg.coverImageId,
        coverImage: pkg.coverImage,
        updatedAt: pkg.updatedAt.toISOString(),
      })),
    })
  } catch (err) {
    console.error('[Packages] Failed to list packages:', err)
    res.status(500).json({ error: 'Failed to load packages.' })
  }
})

export default router
