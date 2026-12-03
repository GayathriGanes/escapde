import { Router, type IRouter } from 'express'
import { PublishingStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { serializeDestination } from '../lib/serializers.js'
import { loadMediaMapForDestinations } from './destinations.js'

const router: IRouter = Router()

const publicDestinationInclude = {
  heroImage: true,
  createdBy: { select: { id: true, name: true, email: true } },
  updatedBy: { select: { id: true, name: true, email: true } },
  packages: {
    where: { status: PublishingStatus.PUBLISHED },
    select: {
      id: true,
      title: true,
      slug: true,
      identifier: true,
      days: true,
      nights: true,
      status: true,
      collection: true,
      startingPrice: true,
      showPrice: true,
      isEnquiryOnlyPrice: true,
      priceBasis: true,
      accommodationCategory: true,
      coverImage: true,
    },
    orderBy: { title: 'asc' as const },
  },
  _count: {
    select: { packages: true },
  },
}

router.get('/homepage-destinations', async (_req, res) => {
  try {
    const settings = await prisma.websiteSetting.findUnique({
      where: { id: 'site-settings' },
      select: { homePageDestinationLimit: true },
    })
    const limit = settings?.homePageDestinationLimit ?? 6

    const destinations = await prisma.destination.findMany({
      where: {
        status: PublishingStatus.PUBLISHED,
        addToHomePage: true,
        homePageVisible: true,
      },
      include: publicDestinationInclude,
      orderBy: [{ homePageOrder: 'asc' }, { name: 'asc' }],
      take: limit,
    })

    const mediaMap = await loadMediaMapForDestinations(destinations)
    res.json({
      limit,
      destinations: destinations.map((d) => serializeDestination(d, mediaMap)),
    })
  } catch (err) {
    console.error('[Public] Homepage destinations error:', err)
    res.status(500).json({ error: 'Failed to retrieve homepage destinations.' })
  }
})

router.get('/destinations', async (_req, res) => {
  try {
    const destinations = await prisma.destination.findMany({
      where: { status: PublishingStatus.PUBLISHED },
      include: publicDestinationInclude,
      orderBy: [{ name: 'asc' }],
    })

    const mediaMap = await loadMediaMapForDestinations(destinations)
    res.json({
      destinations: destinations.map((d) => serializeDestination(d, mediaMap)),
    })
  } catch (err) {
    console.error('[Public] Destinations list error:', err)
    res.status(500).json({ error: 'Failed to retrieve published destinations.' })
  }
})

router.get('/destinations/:slug', async (req, res) => {
  try {
    const dest = await prisma.destination.findFirst({
      where: {
        slug: req.params.slug,
        status: PublishingStatus.PUBLISHED,
      },
      include: publicDestinationInclude,
    })

    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    const mediaMap = await loadMediaMapForDestinations([dest])
    res.json({ destination: serializeDestination(dest, mediaMap) })
  } catch (err) {
    console.error('[Public] Destination detail error:', err)
    res.status(500).json({ error: 'Failed to retrieve destination details.' })
  }
})

router.get('/packages', async (_req, res) => {
  try {
    const packages = await prisma.package.findMany({
      where: { status: PublishingStatus.PUBLISHED },
      include: {
        destination: {
          include: { heroImage: true },
        },
        coverImage: true,
      },
      orderBy: { title: 'asc' },
    })

    res.json({
      packages: packages.map((pkg) => ({
        ...pkg,
        travelType: pkg.travelType.toLowerCase(),
        collection: pkg.collection.toLowerCase(),
        priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
        accommodationCategory: pkg.accommodationCategory.toLowerCase(),
        showPrice: pkg.showPrice,
        startingPrice: pkg.showPrice && pkg.startingPrice ? Number(pkg.startingPrice) : null,
        destination: pkg.destination
          ? {
              ...pkg.destination,
              type: pkg.destination.type.toLowerCase(),
            }
          : null,
      })),
    })
  } catch (err) {
    console.error('[Public] Packages list error:', err)
    res.status(500).json({ error: 'Failed to retrieve packages.' })
  }
})

router.get('/packages/:slug', async (req, res) => {
  try {
    const pkg = await prisma.package.findFirst({
      where: {
        slug: req.params.slug,
        status: PublishingStatus.PUBLISHED,
      },
      include: {
        destination: {
          include: { heroImage: true },
        },
        coverImage: true,
      },
    })

    if (!pkg) {
      res.status(404).json({ error: 'Package not found.' })
      return
    }

    res.json({
      package: {
        ...pkg,
        travelType: pkg.travelType.toLowerCase(),
        collection: pkg.collection.toLowerCase(),
        priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
        accommodationCategory: pkg.accommodationCategory.toLowerCase(),
        showPrice: pkg.showPrice,
        startingPrice: pkg.showPrice && pkg.startingPrice ? Number(pkg.startingPrice) : null,
        destination: pkg.destination
          ? {
              ...pkg.destination,
              type: pkg.destination.type.toLowerCase(),
            }
          : null,
      },
    })
  } catch (err) {
    console.error('[Public] Package detail error:', err)
    res.status(500).json({ error: 'Failed to retrieve package.' })
  }
})

router.get('/site-settings', async (_req, res) => {
  try {
    const settings = await prisma.websiteSetting.findUnique({
      where: { id: 'site-settings' },
    })
    res.json({ settings })
  } catch (err) {
    console.error('[Public] Site settings error:', err)
    res.status(500).json({ error: 'Failed to retrieve site settings.' })
  }
})

export default router
