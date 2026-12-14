import crypto from 'crypto'
import { Router, type IRouter } from 'express'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import {
  DEFAULT_ABOUT_US_CONTENT,
  DEFAULT_HERO_CONTENT,
  loadMediaMapByIds,
  normalizeAboutUsContent,
  normalizeFaqs,
  normalizeHeroContent,
  normalizeTestimonials,
  readAllWebsiteContent,
  stripAboutMediaObjects,
} from '../lib/websiteContent.js'
import { requireAnyPermission, requirePermission } from '../middleware/auth.js'

const router: IRouter = Router()

const safeHrefSchema = z
  .string()
  .trim()
  .min(1, 'Link URL is required.')
  .max(500, 'Link URL is too long.')
  .refine(
    (val) => /^(\/[a-zA-Z0-9\-_./?#=&]*|https?:\/\/|mailto:|tel:)/.test(val),
    { message: 'Link must start with /, http://, https://, mailto:, or tel:.' },
  )

const heroUpdateSchema = z.object({
  eyebrow: z.string().trim().min(1, 'Hero eyebrow is required.').max(160),
  headline: z.string().trim().min(1, 'Hero headline is required.').max(240),
  subheadline: z.string().trim().min(1, 'Hero subheadline is required.').max(1000),
  primaryCtaLabel: z.string().trim().min(1, 'Primary CTA label is required.').max(80),
  primaryCtaHref: safeHrefSchema.optional().default(DEFAULT_HERO_CONTENT.primaryCtaHref),
  secondaryCtaLabel: z.string().trim().min(1, 'Secondary CTA label is required.').max(80),
  secondaryCtaHref: safeHrefSchema.optional().default(DEFAULT_HERO_CONTENT.secondaryCtaHref),
  heroImageId: z.string().trim().min(1).nullable().optional(),
})

const testimonialItemSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  name: z.string().trim().min(1, 'Customer name is required.').max(120),
  content: z.string().trim().min(1, 'Testimonial content is required.').max(2500),
  location: z.string().trim().max(120).optional().default(''),
  trip: z.string().trim().max(160).optional().default(''),
  rating: z.number().int().min(1).max(5).optional().default(5),
  imageId: z.string().trim().min(1).nullable().optional(),
  published: z.boolean().optional().default(false),
  visible: z.boolean().optional().default(true),
  order: z.number().int().min(1).optional(),
})

const testimonialsUpdateSchema = z.object({
  items: z.array(testimonialItemSchema).max(200),
})

const faqItemSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  question: z.string().trim().min(1, 'FAQ question is required.').max(400),
  answer: z.string().trim().min(1, 'FAQ answer is required.').max(4000),
  published: z.boolean().optional().default(false),
  order: z.number().int().min(1).optional(),
})

const faqUpdateSchema = z.object({
  items: z.array(faqItemSchema).max(200),
})

const aboutUpdateSchema = z.object({
  action: z.enum(['draft', 'publish', 'discard']).optional().default('publish'),
  hero: z
    .object({
      eyebrow: z.string().trim().min(1, 'About Hero eyebrow is required.').max(160),
      title: z.string().trim().min(1, 'About Hero heading is required.').max(240),
      copy: z.string().trim().min(1, 'About Hero description is required.').max(1000),
      heroImageId: z.string().trim().min(1).nullable().optional(),
    })
    .optional(),
  story: z
    .object({
      visible: z.boolean().optional().default(true),
      eyebrow: z.string().trim().min(1, 'Our Story eyebrow is required.').max(160),
      heading: z.string().trim().min(1, 'Our Story heading is required.').max(240),
      paragraphs: z
        .array(
          z.object({
            id: z.string().trim().min(1).max(120).optional(),
            text: z.string().trim().min(1, 'Paragraph text cannot be empty.').max(3000),
            order: z.number().int().min(1).optional(),
            visible: z.boolean().optional().default(true),
          }),
        )
        .max(20),
      imageId: z.string().trim().min(1).nullable().optional(),
    })
    .optional(),
  approach: z
    .object({
      visible: z.boolean().optional().default(true),
      eyebrow: z.string().trim().min(1, 'Our Approach eyebrow is required.').max(160),
      items: z
        .array(
          z.object({
            id: z.string().trim().min(1).max(120).optional(),
            title: z.string().trim().min(1, 'Approach card title is required.').max(120),
            description: z.string().trim().max(1000).optional().default(''),
            order: z.number().int().min(1).optional(),
            visible: z.boolean().optional().default(true),
          }),
        )
        .max(20),
    })
    .optional(),
  mission: z
    .object({
      visible: z.boolean().optional().default(true),
      eyebrow: z.string().trim().min(1, 'Mission eyebrow is required.').max(160),
      statement: z.string().trim().min(1, 'Mission statement is required.').max(500),
      footnote: z.string().trim().max(240).optional().default(''),
    })
    .optional(),
  vision: z
    .object({
      visible: z.boolean().optional().default(true),
      eyebrow: z.string().trim().min(1, 'Vision eyebrow is required.').max(160),
      statement: z.string().trim().min(1, 'Vision statement is required.').max(500),
      footnote: z.string().trim().max(240).optional().default(''),
    })
    .optional(),
  services: z
    .object({
      visible: z.boolean().optional().default(true),
      eyebrow: z.string().trim().min(1, 'Services eyebrow is required.').max(160),
      items: z
        .array(
          z.object({
            id: z.string().trim().min(1).max(120).optional(),
            text: z.string().trim().min(1, 'Service item label is required.').max(200),
            order: z.number().int().min(1).optional(),
            visible: z.boolean().optional().default(true),
          }),
        )
        .max(40),
      ctaVisible: z.boolean().optional().default(true),
      ctaLabel: z.string().trim().min(1, 'CTA label is required.').max(100),
      ctaHref: safeHrefSchema.optional().default(DEFAULT_ABOUT_US_CONTENT.services.ctaHref),
    })
    .optional(),
})

router.get('/', requirePermission('website_content', 'view'), async (_req, res) => {
  try {
    const content = await readAllWebsiteContent({ initializeMissing: true })
    res.setHeader('Cache-Control', 'no-store')
    res.json(content)
  } catch (err) {
    console.error('[WebsiteContent] Get error:', err)
    res.status(500).json({ error: 'Failed to retrieve website content.' })
  }
})

router.put('/hero', requireAnyPermission([['website_content', 'edit'], ['website_content', 'publish']]), async (req, res) => {
  try {
    const parsed = heroUpdateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid hero content payload.',
      })
      return
    }

    const input = parsed.data
    const heroImageId = input.heroImageId ?? null
    if (heroImageId) {
      const exists = await prisma.media.findUnique({
        where: { id: heroImageId },
        select: { id: true },
      })
      if (!exists) {
        res.status(400).json({ error: 'Selected hero image was not found in the Media Library.' })
        return
      }
    }

    const mediaMap = await loadMediaMapByIds([heroImageId])
    const normalized = normalizeHeroContent(
      {
        eyebrow: input.eyebrow,
        headline: input.headline,
        subheadline: input.subheadline,
        primaryCtaLabel: input.primaryCtaLabel,
        primaryCtaHref: input.primaryCtaHref,
        secondaryCtaLabel: input.secondaryCtaLabel,
        secondaryCtaHref: input.secondaryCtaHref,
        heroImageId,
      },
      mediaMap,
    )

    const persistJson = {
      eyebrow: normalized.eyebrow,
      headline: normalized.headline,
      subheadline: normalized.subheadline,
      primaryCtaLabel: normalized.primaryCtaLabel,
      primaryCtaHref: normalized.primaryCtaHref,
      secondaryCtaLabel: normalized.secondaryCtaLabel,
      secondaryCtaHref: normalized.secondaryCtaHref,
      heroImageId: normalized.heroImageId,
    }

    const updated = await prisma.websiteContent.upsert({
      where: { sectionKey: 'hero' },
      update: {
        title: 'Hero Banner',
        contentJson: persistJson as Prisma.InputJsonValue,
      },
      create: {
        sectionKey: 'hero',
        title: 'Hero Banner',
        contentJson: persistJson as Prisma.InputJsonValue,
      },
    })

    await recordActivityLog({
      action: 'WEBSITE_HERO_UPDATED',
      entityType: 'WebsiteContent',
      entityId: updated.id,
      description: `Updated public Hero section headline to "${normalized.headline}".`,
      metadata: {
        headline: normalized.headline,
        hasCustomImage: Boolean(normalized.heroImageId),
      },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({
      hero: normalized,
      updatedAt: updated.updatedAt,
    })
  } catch (err) {
    console.error('[WebsiteContent] Update hero error:', err)
    res.status(500).json({ error: 'Failed to update hero content.' })
  }
})

router.put('/testimonials', requireAnyPermission([['website_content', 'edit'], ['website_content', 'publish']]), async (req, res) => {
  try {
    const parsed = testimonialsUpdateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid testimonials payload.',
      })
      return
    }

    const requestedImageIds = parsed.data.items
      .map((item) => item.imageId)
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)

    const mediaMap = await loadMediaMapByIds(requestedImageIds)
    for (const id of requestedImageIds) {
      if (!mediaMap.has(id)) {
        res.status(400).json({
          error: 'One or more selected testimonial customer images were not found in Media Library.',
        })
        return
      }
    }

    const itemsWithIds = parsed.data.items.map((item, idx) => ({
      ...item,
      id: item.id?.trim() || `testimonial-${crypto.randomUUID()}`,
      order: item.order ?? idx + 1,
    }))

    const normalized = normalizeTestimonials(itemsWithIds, mediaMap)
    const persistItems = normalized.map(({ image: _image, ...rest }) => rest)

    const updated = await prisma.websiteContent.upsert({
      where: { sectionKey: 'testimonials' },
      update: {
        title: 'Testimonials',
        contentJson: { items: persistItems } as unknown as Prisma.InputJsonValue,
      },
      create: {
        sectionKey: 'testimonials',
        title: 'Testimonials',
        contentJson: { items: persistItems } as unknown as Prisma.InputJsonValue,
      },
    })

    const publishedVisibleCount = normalized.filter((t) => t.published && t.visible).length

    await recordActivityLog({
      action: 'WEBSITE_TESTIMONIALS_UPDATED',
      entityType: 'WebsiteContent',
      entityId: updated.id,
      description: `Saved ${normalized.length} testimonial(s) (${publishedVisibleCount} published & visible publicly).`,
      metadata: {
        totalCount: normalized.length,
        publishedVisibleCount,
      },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({
      testimonials: normalized,
      updatedAt: updated.updatedAt,
    })
  } catch (err) {
    console.error('[WebsiteContent] Update testimonials error:', err)
    res.status(500).json({ error: 'Failed to update testimonials.' })
  }
})

router.put('/faq', requireAnyPermission([['website_content', 'edit'], ['website_content', 'publish']]), async (req, res) => {
  try {
    const parsed = faqUpdateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid FAQ payload.',
      })
      return
    }

    const itemsWithIds = parsed.data.items.map((item, idx) => ({
      ...item,
      id: item.id?.trim() || `faq-${crypto.randomUUID()}`,
      order: item.order ?? idx + 1,
    }))

    const normalized = normalizeFaqs(itemsWithIds)

    const updated = await prisma.websiteContent.upsert({
      where: { sectionKey: 'faq' },
      update: {
        title: 'FAQ Section',
        contentJson: { items: normalized } as unknown as Prisma.InputJsonValue,
      },
      create: {
        sectionKey: 'faq',
        title: 'FAQ Section',
        contentJson: { items: normalized } as unknown as Prisma.InputJsonValue,
      },
    })

    const publishedCount = normalized.filter((f) => f.published).length

    await recordActivityLog({
      action: 'WEBSITE_FAQ_UPDATED',
      entityType: 'WebsiteContent',
      entityId: updated.id,
      description: `Saved ${normalized.length} FAQ item(s) (${publishedCount} published publicly).`,
      metadata: {
        totalCount: normalized.length,
        publishedCount,
      },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({
      faqs: normalized,
      updatedAt: updated.updatedAt,
    })
  } catch (err) {
    console.error('[WebsiteContent] Update FAQ error:', err)
    res.status(500).json({ error: 'Failed to update FAQs.' })
  }
})

router.put('/about', requireAnyPermission([['website_content', 'edit'], ['website_content', 'publish']]), async (req, res) => {
  try {
    const parsed = aboutUpdateSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid About Us content payload.',
      })
      return
    }

    const input = parsed.data
    const currentState = (await readAllWebsiteContent({ initializeMissing: true })).about
    const existingPublished = currentState.published

    if (input.action === 'discard') {
      const publishedStored = stripAboutMediaObjects(existingPublished)
      const nowIso = new Date().toISOString()
      const persistJson = {
        draft: publishedStored,
        published: publishedStored,
        draftUpdatedAt: nowIso,
        publishedAt: currentState.publishedAt || nowIso,
      }

      const updated = await prisma.websiteContent.upsert({
        where: { sectionKey: 'about' },
        update: {
          title: 'About Us',
          contentJson: persistJson as unknown as Prisma.InputJsonValue,
        },
        create: {
          sectionKey: 'about',
          title: 'About Us',
          contentJson: persistJson as unknown as Prisma.InputJsonValue,
        },
      })

      await recordActivityLog({
        action: 'WEBSITE_ABOUT_DRAFT_DISCARDED',
        entityType: 'WebsiteContent',
        entityId: updated.id,
        description: 'Discarded unpublished About Us draft changes and reverted to published content.',
        ipAddress: req.ip ?? null,
        performedById: req.adminUser?.id ?? null,
      })

      const refreshed = await readAllWebsiteContent({ initializeMissing: false })
      res.json({ about: refreshed.about, updatedAt: updated.updatedAt })
      return
    }

    const mediaIdsToCheck = [input.hero?.heroImageId, input.story?.imageId].filter(
      (id): id is string => typeof id === 'string' && id.trim().length > 0,
    )
    const mediaMap = await loadMediaMapByIds(mediaIdsToCheck)
    for (const id of mediaIdsToCheck) {
      if (!mediaMap.has(id)) {
        res.status(400).json({ error: 'Selected About Us image was not found in Media Library.' })
        return
      }
    }

    const baseDraft = stripAboutMediaObjects(currentState.draft)
    const mergedRaw = {
      hero: input.hero ?? baseDraft.hero,
      story: input.story ?? baseDraft.story,
      approach: input.approach ?? baseDraft.approach,
      mission: input.mission ?? baseDraft.mission,
      vision: input.vision ?? baseDraft.vision,
      services: input.services ?? baseDraft.services,
    }

    const normalizedNext = normalizeAboutUsContent(mergedRaw, mediaMap)
    const nextStored = stripAboutMediaObjects(normalizedNext)
    const publishedStored =
      input.action === 'publish' ? nextStored : stripAboutMediaObjects(existingPublished)
    const nowIso = new Date().toISOString()
    const publishedAt =
      input.action === 'publish' ? nowIso : currentState.publishedAt || nowIso

    const persistJson = {
      draft: nextStored,
      published: publishedStored,
      draftUpdatedAt: nowIso,
      publishedAt,
    }

    const updated = await prisma.websiteContent.upsert({
      where: { sectionKey: 'about' },
      update: {
        title: 'About Us',
        contentJson: persistJson as unknown as Prisma.InputJsonValue,
      },
      create: {
        sectionKey: 'about',
        title: 'About Us',
        contentJson: persistJson as unknown as Prisma.InputJsonValue,
      },
    })

    await recordActivityLog({
      action: input.action === 'publish' ? 'WEBSITE_ABOUT_PUBLISHED' : 'WEBSITE_ABOUT_DRAFT_SAVED',
      entityType: 'WebsiteContent',
      entityId: updated.id,
      description:
        input.action === 'publish'
          ? `Published About Us page content ("${normalizedNext.hero.title}").`
          : `Saved About Us draft changes without modifying live published page.`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    const refreshed = await readAllWebsiteContent({ initializeMissing: false })
    res.json({
      about: refreshed.about,
      updatedAt: updated.updatedAt,
    })
  } catch (err) {
    console.error('[WebsiteContent] Update About Us error:', err)
    res.status(500).json({ error: 'Failed to update About Us content.' })
  }
})

export default router
