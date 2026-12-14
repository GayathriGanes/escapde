import { Router, type IRouter } from 'express'
import { EditorialChannel, PublishingStatus, type Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import {
  isValidSlugFormat,
  normalizeExternalUrl,
  resolveUniqueEditorialSlug,
  sanitizeEditorialHtml,
  serializeEditorialPost,
  slugifyEditorialTitle,
} from '../lib/editorialPosts.js'
import type { RbacModule } from '../lib/rbac.js'
import { requirePermission, userHasPermission } from '../middleware/auth.js'

const createPostSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(220),
  slug: z.string().trim().max(120).optional(),
  coverMediaId: z.string().trim().min(1).nullable().optional(),
  externalLink: z.union([z.string().trim().max(500), z.null()]).optional(),
  excerpt: z.union([z.string().trim().max(600), z.null()]).optional(),
  contentHtml: z.string().max(300000).optional().default(''),
  seoTitle: z.union([z.string().trim().max(180), z.null()]).optional(),
  seoDescription: z.union([z.string().trim().max(500), z.null()]).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional().default('DRAFT'),
  visible: z.boolean().optional().default(true),
})

const updatePostSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(220).optional(),
  slug: z.string().trim().min(1, 'Slug cannot be empty.').max(120).optional(),
  coverMediaId: z.string().trim().min(1).nullable().optional(),
  externalLink: z.union([z.string().trim().max(500), z.null()]).optional(),
  excerpt: z.union([z.string().trim().max(600), z.null()]).optional(),
  contentHtml: z.string().max(300000).optional(),
  seoTitle: z.union([z.string().trim().max(180), z.null()]).optional(),
  seoDescription: z.union([z.string().trim().max(500), z.null()]).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  visible: z.boolean().optional(),
})

const editorialInclude = {
  coverMedia: true,
  createdBy: { select: { id: true, name: true, email: true } },
  updatedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.EditorialPostInclude

export function createEditorialAdminRouter(channel: EditorialChannel): IRouter {
  const router: IRouter = Router()
  const channelLabel = channel === EditorialChannel.JOURNAL ? 'Escapde Journal' : 'Travelogram'
  const actionPrefix = channel === EditorialChannel.JOURNAL ? 'JOURNAL' : 'TRAVELOGRAM'
  const entityType = channel === EditorialChannel.JOURNAL ? 'EditorialJournal' : 'TravelogramStory'
  const moduleKey: RbacModule =
    channel === EditorialChannel.JOURNAL ? 'journals' : 'travelogram'

  router.get('/', requirePermission(moduleKey, 'view'), async (req, res) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
      const statusParam = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : ''
      const visibilityParam =
        typeof req.query.visibility === 'string' ? req.query.visibility.toLowerCase() : ''

      const where: Prisma.EditorialPostWhereInput = { channel }

      if (statusParam === 'DRAFT' || statusParam === 'PUBLISHED' || statusParam === 'ARCHIVED') {
        where.status = statusParam
      }
      if (visibilityParam === 'visible') {
        where.visible = true
      } else if (visibilityParam === 'hidden') {
        where.visible = false
      }
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { slug: { contains: search, mode: 'insensitive' } },
          { excerpt: { contains: search, mode: 'insensitive' } },
        ]
      }

      const [posts, totalCount, publishedCount, draftCount, hiddenCount] = await Promise.all([
        prisma.editorialPost.findMany({
          where,
          include: editorialInclude,
          orderBy: [{ updatedAt: 'desc' }],
        }),
        prisma.editorialPost.count({ where: { channel } }),
        prisma.editorialPost.count({ where: { channel, status: PublishingStatus.PUBLISHED } }),
        prisma.editorialPost.count({ where: { channel, status: PublishingStatus.DRAFT } }),
        prisma.editorialPost.count({ where: { channel, visible: false } }),
      ])

      res.json({
        posts: posts.map(serializeEditorialPost),
        counts: {
          total: totalCount,
          published: publishedCount,
          draft: draftCount,
          hidden: hiddenCount,
        },
      })
    } catch (err) {
      console.error(`[${channelLabel}] List error:`, err)
      res.status(500).json({ error: `Failed to fetch ${channelLabel} entries.` })
    }
  })

  router.get('/:id', requirePermission(moduleKey, 'view'), async (req, res) => {
    try {
      const post = await prisma.editorialPost.findFirst({
        where: { id: req.params.id, channel },
        include: editorialInclude,
      })
      if (!post) {
        res.status(404).json({ error: `${channelLabel} entry not found.` })
        return
      }
      res.json({ post: serializeEditorialPost(post) })
    } catch (err) {
      console.error(`[${channelLabel}] Detail error:`, err)
      res.status(500).json({ error: `Failed to fetch ${channelLabel} entry.` })
    }
  })

  router.post('/', requirePermission(moduleKey, 'create'), async (req, res) => {
    try {
      const parsed = createPostSchema.safeParse(req.body)
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid post payload.' })
        return
      }

      const input = parsed.data
      if (input.status === 'PUBLISHED' && !userHasPermission(req.adminUser, moduleKey, 'publish')) {
        res.status(403).json({
          error: 'You have create permission, but require Publish permission to publish directly.',
          requiredPermission: `${moduleKey}:publish`,
        })
        return
      }
      const normalizedExternal = normalizeExternalUrl(input.externalLink)
      if (normalizedExternal.error) {
        res.status(400).json({ error: normalizedExternal.error })
        return
      }

      if (input.coverMediaId) {
        const mediaExists = await prisma.media.findUnique({
          where: { id: input.coverMediaId },
          select: { id: true },
        })
        if (!mediaExists) {
          res.status(400).json({ error: 'Selected cover media asset does not exist.' })
          return
        }
      }

      let finalSlug: string
      if (input.slug?.trim()) {
        const candidateSlug = slugifyEditorialTitle(input.slug)
        if (!isValidSlugFormat(candidateSlug)) {
          res.status(400).json({ error: 'Slug may contain only lowercase letters, numbers, and hyphens.' })
          return
        }
        const collision = await prisma.editorialPost.findFirst({
          where: { channel, slug: candidateSlug },
          select: { id: true },
        })
        if (collision) {
          res.status(409).json({
            error: `The slug "${candidateSlug}" is already used in ${channelLabel}. Choose a different slug.`,
          })
          return
        }
        finalSlug = candidateSlug
      } else {
        finalSlug = await resolveUniqueEditorialSlug(channel, input.title)
      }

      const sanitizedHtml = sanitizeEditorialHtml(input.contentHtml)
      if (input.status === 'PUBLISHED' && !sanitizedHtml) {
        res.status(400).json({ error: 'Add article content or media before publishing.' })
        return
      }

      const explicitExcerpt = input.excerpt !== undefined ? input.excerpt?.trim() || null : null
      const now = new Date()

      const created = await prisma.editorialPost.create({
        data: {
          channel,
          title: input.title,
          slug: finalSlug,
          coverMediaId: input.coverMediaId ?? null,
          externalLink: normalizedExternal.value,
          contentHtml: sanitizedHtml,
          excerpt: explicitExcerpt,
          seoTitle: input.seoTitle?.trim() || null,
          seoDescription: input.seoDescription?.trim() || null,
          status: input.status,
          visible: input.visible,
          publishedAt: input.status === 'PUBLISHED' ? now : null,
          createdById: req.adminUser?.id ?? null,
          updatedById: req.adminUser?.id ?? null,
        },
        include: editorialInclude,
      })

      await recordActivityLog({
        action:
          created.status === PublishingStatus.PUBLISHED
            ? `${actionPrefix}_PUBLISHED`
            : `${actionPrefix}_CREATED`,
        entityType,
        entityId: created.id,
        description: `${created.status === PublishingStatus.PUBLISHED ? 'Created & published' : 'Saved draft for'} ${channelLabel} "${created.title}".`,
        metadata: { slug: created.slug, status: created.status, visible: created.visible },
        ipAddress: req.ip ?? null,
        performedById: req.adminUser?.id ?? null,
      })

      res.status(201).json({ post: serializeEditorialPost(created) })
    } catch (err) {
      console.error(`[${channelLabel}] Create error:`, err)
      res.status(500).json({ error: `Failed to create ${channelLabel} entry.` })
    }
  })

  router.patch('/:id', requirePermission(moduleKey, 'edit'), async (req, res) => {
    try {
      const existing = await prisma.editorialPost.findFirst({
        where: { id: req.params.id, channel },
      })
      if (!existing) {
        res.status(404).json({ error: `${channelLabel} entry not found.` })
        return
      }

      const parsed = updatePostSchema.safeParse(req.body)
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' })
        return
      }

      const input = parsed.data
      if (
        input.status !== undefined &&
        input.status !== existing.status &&
        (input.status === PublishingStatus.PUBLISHED ||
          existing.status === PublishingStatus.PUBLISHED) &&
        !userHasPermission(req.adminUser, moduleKey, 'publish')
      ) {
        res.status(403).json({
          error: 'Publish permission is required to publish or unpublish entries.',
          requiredPermission: `${moduleKey}:publish`,
        })
        return
      }
      const updateData: Prisma.EditorialPostUpdateInput = {
        updatedBy: req.adminUser?.id ? { connect: { id: req.adminUser.id } } : undefined,
      }

      if (input.title !== undefined) {
        updateData.title = input.title
      }

      if (input.slug !== undefined) {
        const candidateSlug = slugifyEditorialTitle(input.slug)
        if (!isValidSlugFormat(candidateSlug)) {
          res.status(400).json({ error: 'Slug may contain only lowercase letters, numbers, and hyphens.' })
          return
        }
        const collision = await prisma.editorialPost.findFirst({
          where: {
            channel,
            slug: candidateSlug,
            id: { not: existing.id },
          },
          select: { id: true },
        })
        if (collision) {
          res.status(409).json({
            error: `The slug "${candidateSlug}" is already used in ${channelLabel}. Choose a different slug.`,
          })
          return
        }
        updateData.slug = candidateSlug
      }

      if (input.coverMediaId !== undefined) {
        if (input.coverMediaId) {
          const mediaExists = await prisma.media.findUnique({
            where: { id: input.coverMediaId },
            select: { id: true },
          })
          if (!mediaExists) {
            res.status(400).json({ error: 'Selected cover media asset does not exist.' })
            return
          }
          updateData.coverMedia = { connect: { id: input.coverMediaId } }
        } else {
          updateData.coverMedia = { disconnect: true }
        }
      }

      if (input.externalLink !== undefined) {
        const normalizedExternal = normalizeExternalUrl(input.externalLink)
        if (normalizedExternal.error) {
          res.status(400).json({ error: normalizedExternal.error })
          return
        }
        updateData.externalLink = normalizedExternal.value
      }

      let nextContentHtml = existing.contentHtml
      if (input.contentHtml !== undefined) {
        nextContentHtml = sanitizeEditorialHtml(input.contentHtml)
        updateData.contentHtml = nextContentHtml
      }
      if (input.excerpt !== undefined) {
        updateData.excerpt = input.excerpt?.trim() || null
      }

      if (input.seoTitle !== undefined) {
        updateData.seoTitle = input.seoTitle?.trim() || null
      }
      if (input.seoDescription !== undefined) {
        updateData.seoDescription = input.seoDescription?.trim() || null
      }

      if (input.visible !== undefined) {
        updateData.visible = input.visible
      }

      const nextStatus = input.status ?? existing.status
      if (nextStatus === PublishingStatus.PUBLISHED && !nextContentHtml) {
        res.status(400).json({ error: 'Add article content or media before publishing.' })
        return
      }

      if (input.status !== undefined) {
        updateData.status = input.status
        if (input.status === 'PUBLISHED' && !existing.publishedAt) {
          updateData.publishedAt = new Date()
        }
      }

      const updated = await prisma.editorialPost.update({
        where: { id: existing.id },
        data: updateData,
        include: editorialInclude,
      })

      let actionName = `${actionPrefix}_UPDATED`
      if (existing.status !== 'PUBLISHED' && updated.status === 'PUBLISHED') {
        actionName = `${actionPrefix}_PUBLISHED`
      } else if (existing.status === 'PUBLISHED' && updated.status !== 'PUBLISHED') {
        actionName = `${actionPrefix}_UNPUBLISHED`
      }

      await recordActivityLog({
        action: actionName,
        entityType,
        entityId: updated.id,
        description: `Updated ${channelLabel} "${updated.title}" (${updated.status}, ${updated.visible ? 'visible' : 'hidden'}).`,
        metadata: { slug: updated.slug, status: updated.status, visible: updated.visible },
        ipAddress: req.ip ?? null,
        performedById: req.adminUser?.id ?? null,
      })

      res.json({ post: serializeEditorialPost(updated) })
    } catch (err) {
      console.error(`[${channelLabel}] Update error:`, err)
      res.status(500).json({ error: `Failed to update ${channelLabel} entry.` })
    }
  })

  router.delete('/:id', requirePermission(moduleKey, 'delete'), async (req, res) => {
    try {
      const existing = await prisma.editorialPost.findFirst({
        where: { id: req.params.id, channel },
      })
      if (!existing) {
        res.status(404).json({ error: `${channelLabel} entry not found.` })
        return
      }

      await prisma.editorialPost.delete({ where: { id: existing.id } })

      await recordActivityLog({
        action: `${actionPrefix}_DELETED`,
        entityType,
        entityId: existing.id,
        description: `Deleted ${channelLabel} "${existing.title}".`,
        metadata: { slug: existing.slug },
        ipAddress: req.ip ?? null,
        performedById: req.adminUser?.id ?? null,
      })

      res.json({ deleted: true, id: existing.id })
    } catch (err) {
      console.error(`[${channelLabel}] Delete error:`, err)
      res.status(500).json({ error: `Failed to delete ${channelLabel} entry.` })
    }
  })

  return router
}
