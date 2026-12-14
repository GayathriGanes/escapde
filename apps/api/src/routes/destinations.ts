import crypto from 'crypto'
import { Router, type IRouter } from 'express'
import { z } from 'zod'
import { Prisma, PublishingStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { requireAnyPermission, requirePermission } from '../middleware/auth.js'
import {
  collectPageSectionMediaIds,
  mapDestinationTypeFromClient,
  parseGalleryIds,
  serializeDestination,
} from '../lib/serializers.js'
import {
  sanitizeOptionalRichText,
  sanitizeRichText,
  stripHtmlToPlainText,
} from '../lib/sanitizeRichText.js'

const router: IRouter = Router()

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const galleryItemSchema = z.union([
  z.string().min(1),
  z.object({
    id: z.string().optional(),
    image: z.string().min(1).optional(),
    mediaId: z.string().min(1).optional(),
  }),
])

const customFieldSchema = z.object({
  id: z.string().min(1).optional(),
  label: z.string().trim().max(100),
  value: z.string().trim().max(1000).optional().default(''),
  visible: z.boolean().optional().default(true),
})

const sectionItemFieldVisibilitySchema = z
  .object({
    location: z.boolean().optional().default(true),
    websiteUrl: z.boolean().optional().default(true),
    category: z.boolean().optional().default(true),
    startDate: z.boolean().optional().default(true),
    endDate: z.boolean().optional().default(true),
    timing: z.boolean().optional().default(true),
  })
  .optional()
  .default({})

const pageSectionItemSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().max(200).optional().default(''),
  description: z.string().trim().max(15000).optional().default(''),
  imageId: z.string().trim().optional().nullable(),
  location: z.string().trim().max(250).optional().default(''),
  websiteUrl: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().max(120).optional().default(''),
  startDate: z.string().trim().max(60).optional().default(''),
  endDate: z.string().trim().max(60).optional().default(''),
  timing: z.string().trim().max(200).optional().default(''),
  visible: z.boolean().optional().default(true),
  fieldVisibility: sectionItemFieldVisibilitySchema,
  customFields: z.array(customFieldSchema).optional().default([]),
})

const pageSectionSchema = z.object({
  id: z.string().min(1).optional(),
  sectionType: z.enum([
    'attractions',
    'accommodation',
    'festivals',
    'experiences',
    'cuisine',
    'travel_tips',
    'seasonal_guide',
    'custom',
  ]),
  title: z.string().trim().min(1, 'Section title is required.').max(200),
  subtitle: z.string().trim().max(400).optional().default(''),
  showSubtitle: z.boolean().optional().default(true),
  description: z.string().trim().max(15000).optional().default(''),
  imageId: z.string().trim().optional().nullable(),
  layout: z.enum(['grid', 'cards', 'list', 'editorial', 'timeline']).optional().default('grid'),
  visible: z.boolean().optional().default(true),
  order: z.number().int().min(0).optional(),
  items: z.array(pageSectionItemSchema).optional().default([]),
})

const createDestinationSchema = z.object({
  name: z.string().trim().min(2, 'Destination name must be at least 2 characters.').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(SLUG_REGEX, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  countryOrRegion: z.string().trim().min(2, 'Country is required.').max(120),
  type: z.string().trim().min(1, 'Destination type is required.'),
  shortDescription: z.string().trim().max(500).optional().nullable(),
  introduction: z.string().trim().max(20000).optional().nullable(),
  heroImageId: z.string().trim().optional().nullable(),
  gallery: z.array(galleryItemSchema).optional().default([]),
  bestTime: z.string().trim().max(1000).optional().nullable(),
  showBestTime: z.boolean().optional().default(true),
  recommendedDuration: z.string().trim().max(250).optional().nullable(),
  showRecommendedDuration: z.boolean().optional().default(true),
  status: z.nativeEnum(PublishingStatus).optional().default(PublishingStatus.DRAFT),
  tags: z.array(z.string().trim().min(1).max(60)).optional().default([]),
  showTags: z.boolean().optional().default(true),
  addToHomePage: z.boolean().optional().default(false),
  packageIds: z.array(z.string().min(1)).optional().default([]),
  pageSections: z.array(pageSectionSchema).optional().default([]),
})

const updateDestinationSchema = createDestinationSchema.partial()

const bulkArchiveSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, 'Select at least one destination to archive.'),
})

export async function loadMediaMapForDestinations(
  records: Array<{ gallery: unknown; pageSections?: unknown }>,
) {
  const mediaIds = new Set<string>()
  for (const rec of records) {
    for (const entry of parseGalleryIds(rec.gallery)) {
      mediaIds.add(entry.image)
    }
    for (const secMediaId of collectPageSectionMediaIds(rec.pageSections)) {
      mediaIds.add(secMediaId)
    }
  }
  if (mediaIds.size === 0) return new Map()
  const mediaItems = await prisma.media.findMany({
    where: { id: { in: Array.from(mediaIds) } },
  })
  return new Map(mediaItems.map((m) => [m.id, m]))
}

function normalizePageSectionsInput(
  sections: Array<z.infer<typeof pageSectionSchema>> | undefined,
) {
  if (!sections) return []
  return sections.map((sec, idx) => ({
    id: sec.id || crypto.randomBytes(6).toString('hex'),
    sectionType: sec.sectionType,
    title: sec.title.trim(),
    subtitle: (sec.subtitle ?? '').trim(),
    showSubtitle: sec.showSubtitle !== false,
    description: sanitizeRichText(sec.description),
    imageId: sec.imageId?.trim() || null,
    layout: sec.layout ?? 'grid',
    visible: sec.visible !== false,
    order: idx + 1,
    items: (sec.items ?? []).map((it) => ({
      id: it.id || crypto.randomBytes(6).toString('hex'),
      title: (it.title ?? '').trim(),
      description: sanitizeRichText(it.description),
      imageId: it.imageId?.trim() || null,
      location: (it.location ?? '').trim(),
      websiteUrl: (it.websiteUrl ?? '').trim(),
      category: (it.category ?? '').trim(),
      startDate: (it.startDate ?? '').trim(),
      endDate: (it.endDate ?? '').trim(),
      timing: (it.timing ?? '').trim(),
      visible: it.visible !== false,
      fieldVisibility: {
        location: it.fieldVisibility?.location !== false,
        websiteUrl: it.fieldVisibility?.websiteUrl !== false,
        category: it.fieldVisibility?.category !== false,
        startDate: it.fieldVisibility?.startDate !== false,
        endDate: it.fieldVisibility?.endDate !== false,
        timing: it.fieldVisibility?.timing !== false,
      },
      customFields: (it.customFields ?? [])
        .filter((cf) => cf.label.trim().length > 0)
        .map((cf) => ({
          id: cf.id || crypto.randomBytes(5).toString('hex'),
          label: cf.label.trim(),
          value: (cf.value ?? '').trim(),
          visible: cf.visible !== false,
        })),
    })),
  }))
}

function normalizeGalleryInput(
  items: Array<z.infer<typeof galleryItemSchema>> | undefined,
): Array<{ id: string; image: string }> {
  if (!items) return []
  const seen = new Set<string>()
  const normalized: Array<{ id: string; image: string }> = []
  for (const item of items) {
    const mediaId =
      typeof item === 'string' ? item.trim() : (item.image || item.mediaId || '').trim()
    if (!mediaId || seen.has(mediaId)) continue
    seen.add(mediaId)
    normalized.push({
      id:
        typeof item === 'object' && item.id
          ? item.id
          : crypto.randomBytes(6).toString('hex'),
      image: mediaId,
    })
  }
  return normalized
}

function normalizeTags(tags: string[] | undefined): string[] {
  if (!tags) return []
  const seen = new Set<string>()
  const clean: string[] = []
  for (const t of tags) {
    const trimmed = t.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    clean.push(trimmed)
  }
  return clean
}

const destinationInclude = {
  heroImage: true,
  createdBy: { select: { id: true, name: true, email: true } },
  updatedBy: { select: { id: true, name: true, email: true } },
  packages: {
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

router.get('/', requirePermission('destinations', 'view'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const country = typeof req.query.country === 'string' ? req.query.country.trim() : ''
    const typeParam = typeof req.query.type === 'string' ? req.query.type.trim() : ''
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : ''

    const where: Prisma.DestinationWhereInput = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { countryOrRegion: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (country && country.toLowerCase() !== 'all') {
      where.countryOrRegion = { equals: country, mode: 'insensitive' }
    }

    if (typeParam && typeParam.toLowerCase() !== 'all') {
      try {
        where.type = mapDestinationTypeFromClient(typeParam)
      } catch {
        res.status(400).json({ error: `Unsupported destination type filter: ${typeParam}` })
        return
      }
    }

    if (statusParam && statusParam.toUpperCase() !== 'ALL') {
      const upper = statusParam.toUpperCase()
      if (upper === 'DRAFT' || upper === 'PUBLISHED' || upper === 'ARCHIVED') {
        where.status = upper as PublishingStatus
      }
    }

    const [destinations, allForMeta] = await Promise.all([
      prisma.destination.findMany({
        where,
        include: destinationInclude,
        orderBy: [{ name: 'asc' }],
      }),
      prisma.destination.findMany({
        select: {
          countryOrRegion: true,
          status: true,
          addToHomePage: true,
        },
      }),
    ])

    const mediaMap = await loadMediaMapForDestinations(destinations)
    const countries = Array.from(
      new Set(allForMeta.map((d) => d.countryOrRegion.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))

    const stats = {
      total: allForMeta.length,
      published: allForMeta.filter((d) => d.status === 'PUBLISHED').length,
      draft: allForMeta.filter((d) => d.status === 'DRAFT').length,
      archived: allForMeta.filter((d) => d.status === 'ARCHIVED').length,
      homePageSelected: allForMeta.filter((d) => d.addToHomePage).length,
    }

    res.json({
      destinations: destinations.map((d) => serializeDestination(d, mediaMap)),
      countries,
      stats,
    })
  } catch (err) {
    console.error('[Destinations] List error:', err)
    res.status(500).json({ error: 'Failed to load destinations from database.' })
  }
})

router.get('/:id', requirePermission('destinations', 'view'), async (req, res) => {
  try {
    const dest = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: destinationInclude,
    })
    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }
    const mediaMap = await loadMediaMapForDestinations([dest])
    res.json({ destination: serializeDestination(dest, mediaMap) })
  } catch (err) {
    console.error('[Destinations] Get by ID error:', err)
    res.status(500).json({ error: 'Failed to fetch destination details.' })
  }
})

router.post('/', requirePermission('destinations', 'create'), async (req, res) => {
  try {
    const parsed = createDestinationSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid destination input.',
        issues: parsed.error.issues,
      })
      return
    }

    const input = parsed.data
    let mappedType
    try {
      mappedType = mapDestinationTypeFromClient(input.type)
    } catch (err) {
      res.status(400).json({ error: (err as Error).message })
      return
    }

    const existingSlug = await prisma.destination.findUnique({ where: { slug: input.slug } })
    if (existingSlug) {
      res.status(409).json({
        error: `A destination with slug "${input.slug}" already exists. Choose a unique slug.`,
      })
      return
    }

    const normalizedGallery = normalizeGalleryInput(input.gallery)
    const normalizedSections = normalizePageSectionsInput(input.pageSections)
    const mediaIdsToVerify = [
      ...(input.heroImageId ? [input.heroImageId] : []),
      ...normalizedGallery.map((g) => g.image),
      ...collectPageSectionMediaIds(normalizedSections),
    ]
    if (mediaIdsToVerify.length > 0) {
      const foundMedia = await prisma.media.findMany({
        where: { id: { in: Array.from(new Set(mediaIdsToVerify)) } },
        select: { id: true },
      })
      const foundIds = new Set(foundMedia.map((m) => m.id))
      const missing = mediaIdsToVerify.find((id) => !foundIds.has(id))
      if (missing) {
        res.status(400).json({ error: `Referenced media asset "${missing}" does not exist.` })
        return
      }
    }

    const uniquePackageIds = Array.from(new Set(input.packageIds))
    if (uniquePackageIds.length > 0) {
      const foundPackages = await prisma.package.findMany({
        where: { id: { in: uniquePackageIds } },
        select: { id: true },
      })
      if (foundPackages.length !== uniquePackageIds.length) {
        res.status(400).json({ error: 'One or more selected travel packages were not found.' })
        return
      }
    }

    const cleanTags = normalizeTags(input.tags)
    const categoryLabel =
      mappedType === 'EUROPEAN'
        ? 'Europe'
        : mappedType === 'DOMESTIC'
          ? 'Domestic India'
          : input.countryOrRegion

    const sanitizedIntro = sanitizeOptionalRichText(input.introduction)
    const cleanShortDesc = input.shortDescription?.trim() || ''
    const descriptionText = sanitizedIntro || cleanShortDesc || ''
    const plainIntroText = descriptionText ? stripHtmlToPlainText(descriptionText) : ''
    const summaryText =
      cleanShortDesc ||
      (plainIntroText.length > 180 ? `${plainIntroText.slice(0, 177)}...` : plainIntroText)

    const adminId = req.adminUser!.id

    const created = await prisma.$transaction(async (tx) => {
      let nextOrder = 0
      if (input.addToHomePage) {
        const agg = await tx.destination.aggregate({
          where: { addToHomePage: true },
          _max: { homePageOrder: true },
        })
        nextOrder = (agg._max.homePageOrder ?? 0) + 1
      }

      const dest = await tx.destination.create({
        data: {
          id: crypto.randomUUID(),
          name: input.name,
          slug: input.slug,
          type: mappedType,
          countryOrRegion: input.countryOrRegion,
          category: categoryLabel,
          shortDescription: summaryText || null,
          introduction: descriptionText || null,
          bestTime: input.bestTime?.trim() || null,
          showBestTime: input.showBestTime,
          recommendedDuration: input.recommendedDuration?.trim() || null,
          showRecommendedDuration: input.showRecommendedDuration,
          tags: cleanTags,
          showTags: input.showTags,
          status: input.status,
          addToHomePage: input.addToHomePage,
          featured: input.addToHomePage,
          homePageVisible: true,
          homePageOrder: nextOrder,
          heroImageId: input.heroImageId || null,
          gallery: normalizedGallery,
          pageSections: normalizedSections,
          highlights: [],
          attractions: [],
          travelTips: [],
          createdById: adminId,
          updatedById: adminId,
        },
      })

      if (uniquePackageIds.length > 0) {
        await tx.package.updateMany({
          where: { id: { in: uniquePackageIds } },
          data: { destinationId: dest.id },
        })
      }

      return tx.destination.findUniqueOrThrow({
        where: { id: dest.id },
        include: destinationInclude,
      })
    })

    await recordActivityLog({
      action: 'DESTINATION_CREATED',
      entityType: 'Destination',
      entityId: created.id,
      description: `Created destination "${created.name}" (${created.status}) in ${created.countryOrRegion}.`,
      metadata: { slug: created.slug, type: created.type, packageCount: uniquePackageIds.length },
      ipAddress: req.ip ?? null,
      performedById: adminId,
    })

    if (created.addToHomePage) {
      await recordActivityLog({
        action: 'HOMEPAGE_DESTINATION_ADDED',
        entityType: 'Destination',
        entityId: created.id,
        description: `Selected "${created.name}" for Home Page Destinations (order #${created.homePageOrder}).`,
        ipAddress: req.ip ?? null,
        performedById: adminId,
      })
    }

    const mediaMap = await loadMediaMapForDestinations([created])
    res.status(201).json({ destination: serializeDestination(created, mediaMap) })
  } catch (err) {
    console.error('[Destinations] Create error:', err)
    res.status(500).json({ error: 'Failed to create destination.' })
  }
})

router.patch('/:id', requirePermission('destinations', 'edit'), async (req, res) => {
  try {
    const parsed = updateDestinationSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid destination update input.',
        issues: parsed.error.issues,
      })
      return
    }

    const existing = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: { packages: { select: { id: true } } },
    })

    if (!existing) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    const input = parsed.data
    let mappedType = existing.type
    if (input.type !== undefined) {
      try {
        mappedType = mapDestinationTypeFromClient(input.type)
      } catch (err) {
        res.status(400).json({ error: (err as Error).message })
        return
      }
    }

    if (input.slug !== undefined && input.slug !== existing.slug) {
      const slugOwner = await prisma.destination.findUnique({ where: { slug: input.slug } })
      if (slugOwner && slugOwner.id !== existing.id) {
        res.status(409).json({
          error: `Slug "${input.slug}" is already used by "${slugOwner.name}".`,
        })
        return
      }
    }

    const normalizedGallery =
      input.gallery !== undefined ? normalizeGalleryInput(input.gallery) : undefined
    const normalizedSections =
      input.pageSections !== undefined
        ? normalizePageSectionsInput(input.pageSections)
        : undefined

    const mediaIdsToVerify = [
      ...(input.heroImageId ? [input.heroImageId] : []),
      ...(normalizedGallery ? normalizedGallery.map((g) => g.image) : []),
      ...(normalizedSections ? collectPageSectionMediaIds(normalizedSections) : []),
    ]
    if (mediaIdsToVerify.length > 0) {
      const foundMedia = await prisma.media.findMany({
        where: { id: { in: Array.from(new Set(mediaIdsToVerify)) } },
        select: { id: true },
      })
      const foundIds = new Set(foundMedia.map((m) => m.id))
      const missing = mediaIdsToVerify.find((id) => !foundIds.has(id))
      if (missing) {
        res.status(400).json({ error: `Referenced media asset "${missing}" does not exist.` })
        return
      }
    }

    const uniquePackageIds =
      input.packageIds !== undefined ? Array.from(new Set(input.packageIds)) : undefined
    if (uniquePackageIds && uniquePackageIds.length > 0) {
      const foundPackages = await prisma.package.findMany({
        where: { id: { in: uniquePackageIds } },
        select: { id: true },
      })
      if (foundPackages.length !== uniquePackageIds.length) {
        res.status(400).json({ error: 'One or more selected travel packages were not found.' })
        return
      }
    }

    const adminId = req.adminUser!.id

    const updated = await prisma.$transaction(async (tx) => {
      const data: Prisma.DestinationUncheckedUpdateInput = {
        updatedById: adminId,
      }

      if (input.name !== undefined) data.name = input.name
      if (input.slug !== undefined) data.slug = input.slug
      if (input.countryOrRegion !== undefined) data.countryOrRegion = input.countryOrRegion
      if (input.type !== undefined) data.type = mappedType

      if (input.introduction !== undefined) {
        data.introduction = sanitizeOptionalRichText(input.introduction)
      }
      if (input.shortDescription !== undefined) {
        data.shortDescription = input.shortDescription?.trim() || null
      } else if (input.introduction !== undefined && !existing.shortDescription) {
        const plainIntro = stripHtmlToPlainText(sanitizeRichText(input.introduction))
        data.shortDescription =
          plainIntro.length > 180 ? `${plainIntro.slice(0, 177)}...` : plainIntro || null
      }

      if (input.bestTime !== undefined) data.bestTime = input.bestTime?.trim() || null
      if (input.showBestTime !== undefined) data.showBestTime = input.showBestTime
      if (input.recommendedDuration !== undefined) {
        data.recommendedDuration = input.recommendedDuration?.trim() || null
      }
      if (input.showRecommendedDuration !== undefined) {
        data.showRecommendedDuration = input.showRecommendedDuration
      }
      if (input.tags !== undefined) data.tags = normalizeTags(input.tags)
      if (input.showTags !== undefined) data.showTags = input.showTags
      if (input.status !== undefined) data.status = input.status
      if (input.heroImageId !== undefined) data.heroImageId = input.heroImageId || null
      if (normalizedGallery !== undefined) data.gallery = normalizedGallery
      if (normalizedSections !== undefined) data.pageSections = normalizedSections

      if (input.addToHomePage !== undefined) {
        data.addToHomePage = input.addToHomePage
        data.featured = input.addToHomePage
        if (input.addToHomePage && !existing.addToHomePage) {
          const agg = await tx.destination.aggregate({
            where: { addToHomePage: true },
            _max: { homePageOrder: true },
          })
          data.homePageOrder = existing.homePageOrder > 0 ? existing.homePageOrder : (agg._max.homePageOrder ?? 0) + 1
          data.homePageVisible = true
        }
      }

      await tx.destination.update({
        where: { id: existing.id },
        data,
      })

      if (uniquePackageIds !== undefined) {
        const currentIds = existing.packages.map((p) => p.id)
        const toUnlink = currentIds.filter((id) => !uniquePackageIds.includes(id))
        if (toUnlink.length > 0) {
          await tx.package.updateMany({
            where: { id: { in: toUnlink } },
            data: { destinationId: null },
          })
        }
        if (uniquePackageIds.length > 0) {
          await tx.package.updateMany({
            where: { id: { in: uniquePackageIds } },
            data: { destinationId: existing.id },
          })
        }
      }

      return tx.destination.findUniqueOrThrow({
        where: { id: existing.id },
        include: destinationInclude,
      })
    })

    await recordActivityLog({
      action: 'DESTINATION_UPDATED',
      entityType: 'Destination',
      entityId: updated.id,
      description: `Updated destination "${updated.name}" (${updated.slug}).`,
      ipAddress: req.ip ?? null,
      performedById: adminId,
    })

    if (input.status !== undefined && input.status !== existing.status) {
      if (input.status === PublishingStatus.PUBLISHED) {
        await recordActivityLog({
          action: 'DESTINATION_PUBLISHED',
          entityType: 'Destination',
          entityId: updated.id,
          description: `Published destination "${updated.name}".`,
          ipAddress: req.ip ?? null,
          performedById: adminId,
        })
      } else if (input.status === PublishingStatus.ARCHIVED) {
        await recordActivityLog({
          action: 'DESTINATION_ARCHIVED',
          entityType: 'Destination',
          entityId: updated.id,
          description: `Archived destination "${updated.name}".`,
          ipAddress: req.ip ?? null,
          performedById: adminId,
        })
      }
    }

    if (input.addToHomePage !== undefined && input.addToHomePage !== existing.addToHomePage) {
      await recordActivityLog({
        action: input.addToHomePage ? 'HOMEPAGE_DESTINATION_ADDED' : 'HOMEPAGE_DESTINATION_REMOVED',
        entityType: 'Destination',
        entityId: updated.id,
        description: input.addToHomePage
          ? `Added "${updated.name}" to Home Page Destinations.`
          : `Removed "${updated.name}" from Home Page Destinations.`,
        ipAddress: req.ip ?? null,
        performedById: adminId,
      })
    }

    const mediaMap = await loadMediaMapForDestinations([updated])
    res.json({ destination: serializeDestination(updated, mediaMap) })
  } catch (err) {
    console.error('[Destinations] Update error:', err)
    res.status(500).json({ error: 'Failed to update destination.' })
  }
})

router.post('/:id/publish', requirePermission('destinations', 'publish'), async (req, res) => {
  try {
    const existing = await prisma.destination.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    const updated = await prisma.destination.update({
      where: { id: existing.id },
      data: {
        status: PublishingStatus.PUBLISHED,
        updatedById: req.adminUser!.id,
      },
      include: destinationInclude,
    })

    await recordActivityLog({
      action: 'DESTINATION_PUBLISHED',
      entityType: 'Destination',
      entityId: updated.id,
      description: `Published destination "${updated.name}" (${updated.slug}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    const mediaMap = await loadMediaMapForDestinations([updated])
    res.json({ destination: serializeDestination(updated, mediaMap) })
  } catch (err) {
    console.error('[Destinations] Publish error:', err)
    res.status(500).json({ error: 'Failed to publish destination.' })
  }
})

router.post('/:id/archive', requireAnyPermission([['destinations', 'delete'], ['destinations', 'manage']]), async (req, res) => {
  try {
    const existing = await prisma.destination.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    const updated = await prisma.destination.update({
      where: { id: existing.id },
      data: {
        status: PublishingStatus.ARCHIVED,
        updatedById: req.adminUser!.id,
      },
      include: destinationInclude,
    })

    await recordActivityLog({
      action: 'DESTINATION_ARCHIVED',
      entityType: 'Destination',
      entityId: updated.id,
      description: `Archived destination "${updated.name}" (${updated.slug}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    const mediaMap = await loadMediaMapForDestinations([updated])
    res.json({ destination: serializeDestination(updated, mediaMap) })
  } catch (err) {
    console.error('[Destinations] Archive error:', err)
    res.status(500).json({ error: 'Failed to archive destination.' })
  }
})

router.post('/bulk-archive', requireAnyPermission([['destinations', 'delete'], ['destinations', 'manage']]), async (req, res) => {
  try {
    const parsed = bulkArchiveSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid selection.' })
      return
    }

    const uniqueIds = Array.from(new Set(parsed.data.ids))
    const targets = await prisma.destination.findMany({
      where: { id: { in: uniqueIds } },
      select: { id: true, name: true },
    })

    if (targets.length === 0) {
      res.status(404).json({ error: 'No matching destinations found.' })
      return
    }

    await prisma.destination.updateMany({
      where: { id: { in: targets.map((t) => t.id) } },
      data: {
        status: PublishingStatus.ARCHIVED,
        updatedById: req.adminUser!.id,
      },
    })

    await recordActivityLog({
      action: 'DESTINATION_BULK_ARCHIVED',
      entityType: 'Destination',
      description: `Bulk archived ${targets.length} destination(s): ${targets.map((t) => t.name).join(', ')}.`,
      metadata: { ids: targets.map((t) => t.id) },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    res.json({ archivedCount: targets.length, ids: targets.map((t) => t.id) })
  } catch (err) {
    console.error('[Destinations] Bulk archive error:', err)
    res.status(500).json({ error: 'Failed to archive selected destinations.' })
  }
})

router.delete('/:id', requirePermission('destinations', 'delete'), async (req, res) => {
  try {
    const existing = await prisma.destination.findUnique({
      where: { id: req.params.id },
      include: {
        packages: {
          select: { id: true, title: true, identifier: true },
        },
      },
    })

    if (!existing) {
      res.status(404).json({ error: 'Destination not found.' })
      return
    }

    if (existing.packages.length > 0) {
      res.status(409).json({
        error: `Cannot delete "${existing.name}" because it has ${existing.packages.length} linked travel package(s): ${existing.packages
          .map((p) => p.title)
          .join(', ')}. Please unlink or reassign those packages first, or archive the destination instead.`,
        linkedPackages: existing.packages,
      })
      return
    }

    await prisma.destination.delete({ where: { id: existing.id } })

    await recordActivityLog({
      action: 'DESTINATION_DELETED',
      entityType: 'Destination',
      entityId: existing.id,
      description: `Deleted destination "${existing.name}" (${existing.slug}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser!.id,
    })

    res.json({ success: true, deletedId: existing.id })
  } catch (err) {
    console.error('[Destinations] Delete error:', err)
    res.status(500).json({ error: 'Failed to delete destination.' })
  }
})

export default router
