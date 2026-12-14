import crypto from 'crypto'
import { Router, type IRouter } from 'express'
import { z } from 'zod'
import {
  AccommodationCategory,
  PackageCollection,
  PriceBasis,
  Prisma,
  PublishingStatus,
  TravelType,
} from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { requireAnyPermission, requirePermission } from '../middleware/auth.js'
import { sanitizeOptionalRichText, sanitizeRichText } from '../lib/sanitizeRichText.js'
import {
  PREDEFINED_PACKAGE_SECTION_DEFS,
  serializePackageSections,
  type PackageSectionRecord,
} from '../lib/serializers.js'

const router: IRouter = Router()

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const textItemSchema = z.union([
  z.string().trim().min(1),
  z.object({
    id: z.string().optional(),
    text: z.string().trim().min(1),
  }),
])

const packageSectionPointSchema = z.object({
  id: z.string().optional(),
  text: z.string().trim().max(500).optional().default(''),
})

const packageSectionSchema = z.object({
  id: z.string().optional(),
  sectionType: z.enum([
    'highlights',
    'inclusions',
    'exclusions',
    'notes',
    'accommodation',
    'custom',
  ]),
  kind: z.enum(['predefined', 'custom']).optional(),
  title: z.string().trim().max(160).optional().default(''),
  visible: z.boolean().optional().default(true),
  order: z.number().int().min(1).optional(),
  points: z.array(packageSectionPointSchema).optional().default([]),
})

const accommodationItemSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1),
  category: z.string().trim().optional().default('Comfort'),
  nights: z.number().int().min(1).default(1),
  room: z.string().trim().optional().default(''),
})

const itineraryDaySchema = z.object({
  id: z.string().optional(),
  day: z.number().int().min(1),
  title: z.string().trim().min(1, 'Day title is required.'),
  location: z.string().trim().optional().default(''),
  description: z.string().trim().max(15000).optional().default(''),
  transfer: z.string().trim().optional().nullable(),
  meals: z.array(z.string().trim()).optional().default([]),
  activities: z.array(textItemSchema).optional().default([]),
  accommodation: z.string().trim().optional().nullable(),
  notes: z.string().trim().max(5000).optional().nullable(),
})

const createPackageSchema = z.object({
  title: z.string().trim().min(2, 'Package title must be at least 2 characters.').max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(SLUG_REGEX, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  identifier: z.string().trim().min(2, 'Package code/identifier is required.').max(40),
  destinationId: z.string().trim().optional().nullable(),
  travelType: z
    .string()
    .trim()
    .min(1)
    .refine((v) => ['domestic', 'international'].includes(v.toLowerCase()), {
      message: 'Travel type must be domestic or international.',
    }),
  collection: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) => v.toUpperCase() in PackageCollection,
      { message: 'Invalid package collection.' },
    ),
  summary: z.string().trim().max(20000).optional().default(''),
  days: z.number().int().min(1).max(60),
  nights: z.number().int().min(0).max(60),
  startingPrice: z.number().min(0).optional().nullable(),
  showPrice: z.boolean().optional().default(true),
  isEnquiryOnlyPrice: z.boolean().optional().default(false),
  priceBasis: z.string().trim().optional().default('per-person'),
  accommodationCategory: z.string().trim().optional().default('comfort'),
  featured: z.boolean().optional().default(false),
  status: z.nativeEnum(PublishingStatus).optional().default(PublishingStatus.DRAFT),
  coverImageId: z.string().trim().optional().nullable(),
  highlights: z.array(textItemSchema).optional().default([]),
  inclusions: z.array(textItemSchema).optional().default([]),
  exclusions: z.array(textItemSchema).optional().default([]),
  importantNotes: z.array(textItemSchema).optional().default([]),
  accommodation: z.array(accommodationItemSchema).optional().default([]),
  itinerary: z.array(itineraryDaySchema).optional().default([]),
  packageSections: z.array(packageSectionSchema).optional(),
})

const updatePackageSchema = createPackageSchema.partial()

function mapTravelType(value: string): TravelType {
  const n = value.trim().toLowerCase()
  if (n === 'domestic') return TravelType.DOMESTIC
  if (n === 'international') return TravelType.INTERNATIONAL
  throw new Error(`Invalid travel type: "${value}"`)
}

function mapCollection(value: string): PackageCollection {
  const n = value.trim().toUpperCase()
  if (n in PackageCollection) {
    return PackageCollection[n as keyof typeof PackageCollection]
  }
  throw new Error(`Invalid package collection: "${value}"`)
}

function mapPriceBasis(value: string): PriceBasis {
  const n = value.trim().toLowerCase()
  if (n === 'per-couple' || n === 'per_couple') return PriceBasis.PER_COUPLE
  if (n === 'per-group' || n === 'per_group') return PriceBasis.PER_GROUP
  return PriceBasis.PER_PERSON
}

function mapAccommodationCategory(value: string): AccommodationCategory {
  const n = value.trim().toLowerCase()
  if (n === 'smart') return AccommodationCategory.SMART
  if (n === 'premium') return AccommodationCategory.PREMIUM
  return AccommodationCategory.COMFORT
}

function normalizeTextItems(items: Array<z.infer<typeof textItemSchema>> | undefined) {
  if (!items) return []
  return items.map((entry) => ({
    id:
      typeof entry === 'object' && entry.id
        ? entry.id
        : crypto.randomBytes(6).toString('hex'),
    text: typeof entry === 'string' ? entry.trim() : entry.text.trim(),
  }))
}

function normalizeAccommodation(
  items: Array<z.infer<typeof accommodationItemSchema>> | undefined,
) {
  if (!items) return []
  return items.map((acc) => ({
    id: acc.id || crypto.randomBytes(6).toString('hex'),
    name: acc.name.trim(),
    category: acc.category.trim() || 'Comfort',
    nights: acc.nights,
    room: acc.room.trim(),
  }))
}

function normalizeItinerary(days: Array<z.infer<typeof itineraryDaySchema>> | undefined) {
  if (!days) return []
  return [...days]
    .sort((a, b) => a.day - b.day)
    .map((d, idx) => ({
      id: d.id || crypto.randomBytes(6).toString('hex'),
      day: idx + 1,
      title: d.title.trim(),
      location: (d.location ?? '').trim(),
      description: sanitizeRichText(d.description),
      transfer: d.transfer?.trim() || null,
      meals: (d.meals ?? []).filter(Boolean),
      activities: normalizeTextItems(d.activities),
      accommodation: d.accommodation?.trim() || null,
      notes: sanitizeOptionalRichText(d.notes),
    }))
}

function normalizePackageSectionsForSave(
  rawSections: Array<z.infer<typeof packageSectionSchema>> | undefined,
  legacyArrays: {
    highlights: Array<{ id: string; text: string }>
    inclusions: Array<{ id: string; text: string }>
    exclusions: Array<{ id: string; text: string }>
    importantNotes: Array<{ id: string; text: string }>
  },
  existingSections?: PackageSectionRecord[],
): {
  sections: PackageSectionRecord[]
  highlights: Array<{ id: string; text: string }>
  inclusions: Array<{ id: string; text: string }>
  exclusions: Array<{ id: string; text: string }>
  importantNotes: Array<{ id: string; text: string }>
  error?: string
} {
  let highlights = legacyArrays.highlights
  let inclusions = legacyArrays.inclusions
  let exclusions = legacyArrays.exclusions
  let importantNotes = legacyArrays.importantNotes

  const cleanPoints = (pts: Array<{ id?: string; text?: string }>) =>
    pts
      .map((p) => ({
        id: p.id?.trim() || crypto.randomBytes(6).toString('hex'),
        text: (p.text ?? '').trim(),
      }))
      .filter((p) => p.text.length > 0)

  if (!rawSections) {
    const base =
      existingSections && existingSections.length > 0
        ? existingSections
        : PREDEFINED_PACKAGE_SECTION_DEFS.map((def, idx) => ({
            id: def.id,
            sectionType: def.sectionType,
            kind: 'predefined' as const,
            title: def.defaultTitle,
            visible: true,
            order: idx + 1,
            points: [],
          }))

    const synced = base.map((sec, idx) => ({
      ...sec,
      order: idx + 1,
      points:
        sec.sectionType === 'highlights'
          ? highlights
          : sec.sectionType === 'inclusions'
            ? inclusions
            : sec.sectionType === 'exclusions'
              ? exclusions
              : sec.sectionType === 'notes'
                ? importantNotes
                : sec.sectionType === 'accommodation'
                  ? []
                  : sec.points,
    }))

    return { sections: synced, highlights, inclusions, exclusions, importantNotes }
  }

  const seenPredefined = new Set<string>()
  const normalized: PackageSectionRecord[] = []

  for (let i = 0; i < rawSections.length; i++) {
    const sec = rawSections[i]
    if (sec.sectionType !== 'custom') {
      if (seenPredefined.has(sec.sectionType)) continue
      seenPredefined.add(sec.sectionType)
    }

    const predefMeta = PREDEFINED_PACKAGE_SECTION_DEFS.find((d) => d.sectionType === sec.sectionType)
    const trimmedTitle = (sec.title ?? '').trim()
    const pts = sec.sectionType === 'accommodation' ? [] : cleanPoints(sec.points ?? [])

    if (sec.sectionType === 'custom' && !trimmedTitle) {
      if (pts.length === 0) {
        continue
      }
      return {
        sections: [],
        highlights,
        inclusions,
        exclusions,
        importantNotes,
        error: 'Custom sections require a section title.',
      }
    }

    const finalTitle = trimmedTitle || predefMeta?.defaultTitle || 'Custom Section'
    const finalId = sec.id?.trim() || predefMeta?.id || crypto.randomBytes(6).toString('hex')

    if (sec.sectionType === 'highlights') {
      highlights = pts
    } else if (sec.sectionType === 'inclusions') {
      inclusions = pts
    } else if (sec.sectionType === 'exclusions') {
      exclusions = pts
    } else if (sec.sectionType === 'notes') {
      importantNotes = pts
    }

    const resolvedPoints =
      sec.sectionType === 'highlights'
        ? highlights
        : sec.sectionType === 'inclusions'
          ? inclusions
          : sec.sectionType === 'exclusions'
            ? exclusions
            : sec.sectionType === 'notes'
              ? importantNotes
              : pts

    normalized.push({
      id: finalId,
      sectionType: sec.sectionType,
      kind: sec.sectionType === 'custom' ? 'custom' : 'predefined',
      title: finalTitle,
      visible: sec.visible !== false,
      order: normalized.length + 1,
      points: resolvedPoints,
    })
  }

  for (const def of PREDEFINED_PACKAGE_SECTION_DEFS) {
    if (!seenPredefined.has(def.sectionType)) {
      const legacyPts =
        def.sectionType === 'highlights'
          ? highlights
          : def.sectionType === 'inclusions'
            ? inclusions
            : def.sectionType === 'exclusions'
              ? exclusions
              : def.sectionType === 'notes'
                ? importantNotes
                : []
      normalized.push({
        id: def.id,
        sectionType: def.sectionType,
        kind: 'predefined',
        title: def.defaultTitle,
        visible: true,
        order: normalized.length + 1,
        points: legacyPts,
      })
    }
  }

  return { sections: normalized, highlights, inclusions, exclusions, importantNotes }
}

function serializePackage(pkg: Prisma.PackageGetPayload<{
  include: {
    destination: { select: { id: true; name: true; slug: true; status: true } }
    coverImage: true
  }
}>) {
  return {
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
    showPrice: pkg.showPrice,
    startingPrice: pkg.startingPrice !== null ? Number(pkg.startingPrice) : 0,
    priceBasis: pkg.priceBasis.toLowerCase().replace('_', '-'),
    accommodationCategory: pkg.accommodationCategory.toLowerCase(),
    featured: pkg.featured,
    status: pkg.status,
    destinationId: pkg.destinationId,
    destinationName: pkg.destination?.name ?? 'Unassigned',
    destination: pkg.destination,
    coverImageId: pkg.coverImageId,
    coverImage: pkg.coverImage,
    coverImageFilename: pkg.coverImage?.filename ?? '',
    highlights: Array.isArray(pkg.highlights) ? pkg.highlights : [],
    itinerary: Array.isArray(pkg.itinerary) ? pkg.itinerary : [],
    accommodation: Array.isArray(pkg.accommodation) ? pkg.accommodation : [],
    inclusions: Array.isArray(pkg.inclusions) ? pkg.inclusions : [],
    exclusions: Array.isArray(pkg.exclusions) ? pkg.exclusions : [],
    importantNotes: Array.isArray(pkg.importantNotes) ? pkg.importantNotes : [],
    packageSections: serializePackageSections(pkg),
    createdAt: pkg.createdAt.toISOString(),
    updatedAt: pkg.updatedAt.toISOString(),
  }
}

const packageInclude = {
  destination: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
    },
  },
  coverImage: true,
}

router.get('/', requirePermission('packages', 'view'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const travelTypeParam =
      typeof req.query.travelType === 'string' ? req.query.travelType.trim() : ''
    const collectionParam =
      typeof req.query.collection === 'string' ? req.query.collection.trim() : ''
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : ''

    const where: Prisma.PackageWhereInput = {}
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { identifier: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { destination: { name: { contains: search, mode: 'insensitive' } } },
      ]
    }
    if (travelTypeParam && travelTypeParam.toLowerCase() !== 'all') {
      where.travelType = mapTravelType(travelTypeParam)
    }
    if (collectionParam && collectionParam.toLowerCase() !== 'all') {
      where.collection = mapCollection(collectionParam)
    }
    if (statusParam && statusParam.toUpperCase() !== 'ALL') {
      const u = statusParam.toUpperCase()
      if (u === 'DRAFT' || u === 'PUBLISHED' || u === 'ARCHIVED') {
        where.status = u as PublishingStatus
      }
    }

    const [packages, allForStats] = await Promise.all([
      prisma.package.findMany({
        where,
        include: packageInclude,
        orderBy: { title: 'asc' },
      }),
      prisma.package.findMany({
        select: { status: true, travelType: true },
      }),
    ])

    res.json({
      packages: packages.map(serializePackage),
      stats: {
        total: allForStats.length,
        published: allForStats.filter((p) => p.status === 'PUBLISHED').length,
        draft: allForStats.filter((p) => p.status === 'DRAFT').length,
        archived: allForStats.filter((p) => p.status === 'ARCHIVED').length,
      },
    })
  } catch (err) {
    console.error('[Packages] Failed to list packages:', err)
    res.status(500).json({ error: 'Failed to load packages.' })
  }
})

router.get('/:id', requirePermission('packages', 'view'), async (req, res) => {
  try {
    const pkg = await prisma.package.findUnique({
      where: { id: req.params.id },
      include: packageInclude,
    })
    if (!pkg) {
      res.status(404).json({ error: 'Package not found.' })
      return
    }
    res.json({ package: serializePackage(pkg) })
  } catch (err) {
    console.error('[Packages] Get error:', err)
    res.status(500).json({ error: 'Failed to load package details.' })
  }
})

router.post('/', requirePermission('packages', 'create'), async (req, res) => {
  try {
    const parsed = createPackageSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid package payload.',
      })
      return
    }

    const input = parsed.data
    const [existingSlug, existingIdentifier] = await Promise.all([
      prisma.package.findUnique({ where: { slug: input.slug } }),
      prisma.package.findUnique({ where: { identifier: input.identifier } }),
    ])
    if (existingSlug) {
      res.status(409).json({ error: `A package with slug "${input.slug}" already exists.` })
      return
    }
    if (existingIdentifier) {
      res.status(409).json({
        error: `A package with code "${input.identifier}" already exists.`,
      })
      return
    }

    if (input.destinationId) {
      const dest = await prisma.destination.findUnique({
        where: { id: input.destinationId },
        select: { id: true },
      })
      if (!dest) {
        res.status(400).json({ error: 'Selected destination was not found.' })
        return
      }
    }

    if (input.coverImageId) {
      const media = await prisma.media.findUnique({
        where: { id: input.coverImageId },
        select: { id: true },
      })
      if (!media) {
        res.status(400).json({ error: 'Selected cover image was not found.' })
        return
      }
    }

    const normalizedSections = normalizePackageSectionsForSave(input.packageSections, {
      highlights: normalizeTextItems(input.highlights),
      inclusions: normalizeTextItems(input.inclusions),
      exclusions: normalizeTextItems(input.exclusions),
      importantNotes: normalizeTextItems(input.importantNotes),
    })
    if (normalizedSections.error) {
      res.status(400).json({ error: normalizedSections.error })
      return
    }

    const created = await prisma.package.create({
      data: {
        id: crypto.randomUUID(),
        title: input.title,
        slug: input.slug,
        identifier: input.identifier,
        destinationId: input.destinationId || null,
        travelType: mapTravelType(input.travelType),
        collection: mapCollection(input.collection),
        summary: sanitizeRichText(input.summary),
        days: input.days,
        nights: input.nights,
        isEnquiryOnlyPrice: input.isEnquiryOnlyPrice,
        showPrice: input.showPrice,
        startingPrice:
          input.startingPrice !== null && input.startingPrice !== undefined
            ? input.startingPrice
            : null,
        priceBasis: mapPriceBasis(input.priceBasis),
        accommodationCategory: mapAccommodationCategory(input.accommodationCategory),
        featured: input.featured,
        status: input.status,
        coverImageId: input.coverImageId || null,
        highlights: normalizedSections.highlights,
        inclusions: normalizedSections.inclusions,
        exclusions: normalizedSections.exclusions,
        importantNotes: normalizedSections.importantNotes,
        packageSections: normalizedSections.sections as unknown as Prisma.InputJsonValue,
        accommodation: normalizeAccommodation(input.accommodation),
        itinerary: normalizeItinerary(input.itinerary),
      },
      include: packageInclude,
    })

    await recordActivityLog({
      action: 'PACKAGE_CREATED',
      entityType: 'Package',
      entityId: created.id,
      description: `Created travel package "${created.title}" (${created.identifier}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.status(201).json({ package: serializePackage(created) })
  } catch (err) {
    console.error('[Packages] Create error:', err)
    res.status(500).json({ error: 'Failed to create travel package.' })
  }
})

router.patch('/:id', requirePermission('packages', 'edit'), async (req, res) => {
  try {
    const parsed = updatePackageSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid package update payload.',
      })
      return
    }

    const existing = await prisma.package.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Package not found.' })
      return
    }

    const input = parsed.data

    if (input.slug !== undefined && input.slug !== existing.slug) {
      const conflict = await prisma.package.findUnique({ where: { slug: input.slug } })
      if (conflict && conflict.id !== existing.id) {
        res.status(409).json({ error: `Slug "${input.slug}" is already used by "${conflict.title}".` })
        return
      }
    }
    if (input.identifier !== undefined && input.identifier !== existing.identifier) {
      const conflict = await prisma.package.findUnique({
        where: { identifier: input.identifier },
      })
      if (conflict && conflict.id !== existing.id) {
        res.status(409).json({ error: `Code "${input.identifier}" is already in use.` })
        return
      }
    }

    const data: Prisma.PackageUncheckedUpdateInput = {}
    if (input.title !== undefined) data.title = input.title
    if (input.slug !== undefined) data.slug = input.slug
    if (input.identifier !== undefined) data.identifier = input.identifier
    if (input.destinationId !== undefined) data.destinationId = input.destinationId || null
    if (input.travelType !== undefined) data.travelType = mapTravelType(input.travelType)
    if (input.collection !== undefined) data.collection = mapCollection(input.collection)
    if (input.summary !== undefined) data.summary = sanitizeRichText(input.summary)
    if (input.days !== undefined) data.days = input.days
    if (input.nights !== undefined) data.nights = input.nights
    if (input.isEnquiryOnlyPrice !== undefined) {
      data.isEnquiryOnlyPrice = input.isEnquiryOnlyPrice
    }
    if (input.showPrice !== undefined) data.showPrice = input.showPrice
    if (input.startingPrice !== undefined) data.startingPrice = input.startingPrice
    if (input.priceBasis !== undefined) data.priceBasis = mapPriceBasis(input.priceBasis)
    if (input.accommodationCategory !== undefined) {
      data.accommodationCategory = mapAccommodationCategory(input.accommodationCategory)
    }
    if (input.featured !== undefined) data.featured = input.featured
    if (input.status !== undefined) data.status = input.status
    if (input.coverImageId !== undefined) data.coverImageId = input.coverImageId || null
    const existingSections = serializePackageSections(existing)
    const legacyArraysForUpdate = {
      highlights:
        input.highlights !== undefined
          ? normalizeTextItems(input.highlights)
          : serializePackageSections(existing).find((s) => s.sectionType === 'highlights')?.points ??
            [],
      inclusions:
        input.inclusions !== undefined
          ? normalizeTextItems(input.inclusions)
          : serializePackageSections(existing).find((s) => s.sectionType === 'inclusions')?.points ??
            [],
      exclusions:
        input.exclusions !== undefined
          ? normalizeTextItems(input.exclusions)
          : serializePackageSections(existing).find((s) => s.sectionType === 'exclusions')?.points ??
            [],
      importantNotes:
        input.importantNotes !== undefined
          ? normalizeTextItems(input.importantNotes)
          : serializePackageSections(existing).find((s) => s.sectionType === 'notes')?.points ?? [],
    }

    if (
      input.packageSections !== undefined ||
      input.highlights !== undefined ||
      input.inclusions !== undefined ||
      input.exclusions !== undefined ||
      input.importantNotes !== undefined
    ) {
      const normalizedSections = normalizePackageSectionsForSave(
        input.packageSections,
        legacyArraysForUpdate,
        existingSections,
      )
      if (normalizedSections.error) {
        res.status(400).json({ error: normalizedSections.error })
        return
      }
      data.packageSections = normalizedSections.sections as unknown as Prisma.InputJsonValue
      data.highlights = normalizedSections.highlights
      data.inclusions = normalizedSections.inclusions
      data.exclusions = normalizedSections.exclusions
      data.importantNotes = normalizedSections.importantNotes
    }
    if (input.accommodation !== undefined) {
      data.accommodation = normalizeAccommodation(input.accommodation)
    }
    if (input.itinerary !== undefined) {
      data.itinerary = normalizeItinerary(input.itinerary)
    }

    const updated = await prisma.package.update({
      where: { id: existing.id },
      data,
      include: packageInclude,
    })

    await recordActivityLog({
      action:
        input.itinerary !== undefined && Object.keys(input).length === 1
          ? 'PACKAGE_ITINERARY_UPDATED'
          : 'PACKAGE_UPDATED',
      entityType: 'Package',
      entityId: updated.id,
      description: `Updated package "${updated.title}" (${updated.identifier}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({ package: serializePackage(updated) })
  } catch (err) {
    console.error('[Packages] Update error:', err)
    res.status(500).json({ error: 'Failed to update package.' })
  }
})

router.post('/:id/publish', requirePermission('packages', 'publish'), async (req, res) => {
  try {
    const existing = await prisma.package.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Package not found.' })
      return
    }
    const updated = await prisma.package.update({
      where: { id: existing.id },
      data: { status: PublishingStatus.PUBLISHED },
      include: packageInclude,
    })
    await recordActivityLog({
      action: 'PACKAGE_PUBLISHED',
      entityType: 'Package',
      entityId: updated.id,
      description: `Published package "${updated.title}" (${updated.identifier}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })
    res.json({ package: serializePackage(updated) })
  } catch (err) {
    console.error('[Packages] Publish error:', err)
    res.status(500).json({ error: 'Failed to publish package.' })
  }
})

router.post('/:id/archive', requireAnyPermission([['packages', 'delete'], ['packages', 'manage']]), async (req, res) => {
  try {
    const existing = await prisma.package.findUnique({ where: { id: req.params.id } })
    if (!existing) {
      res.status(404).json({ error: 'Package not found.' })
      return
    }
    const updated = await prisma.package.update({
      where: { id: existing.id },
      data: { status: PublishingStatus.ARCHIVED },
      include: packageInclude,
    })
    await recordActivityLog({
      action: 'PACKAGE_ARCHIVED',
      entityType: 'Package',
      entityId: updated.id,
      description: `Archived package "${updated.title}" (${updated.identifier}).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })
    res.json({ package: serializePackage(updated) })
  } catch (err) {
    console.error('[Packages] Archive error:', err)
    res.status(500).json({ error: 'Failed to archive package.' })
  }
})

export default router
