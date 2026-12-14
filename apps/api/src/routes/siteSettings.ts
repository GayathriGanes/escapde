import { Router, type IRouter } from 'express'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { normalizeAndValidateSocialLinks } from '../lib/socialLinks.js'
import { requireAnyPermission, requirePermission } from '../middleware/auth.js'

const router: IRouter = Router()

const logoUrlSchema = z
  .string()
  .trim()
  .max(1000, 'Logo URL is too long.')
  .refine(
    (value) =>
      /^(https?:\/\/|\/uploads\/|\/api\/media\/file\/)/i.test(value) &&
      !/^(javascript|data|vbscript):/i.test(value),
    {
      message: 'Logo URL must be a valid HTTP(S) or uploaded media URL.',
    },
  )

const updateSiteSettingsSchema = z.object({
  logoUrl: z.union([logoUrlSchema, z.null()]).optional(),
  brandName: z.string().trim().min(1, 'Brand name is required.').max(120).optional(),
  tagline: z.string().trim().min(1, 'Tagline is required.').max(200).optional(),
  phone: z.string().trim().min(5, 'Phone number is required.').max(40).optional(),
  email: z.string().trim().email('Enter a valid booking email.').max(160).optional(),
  instagram: z.string().trim().min(1, 'Instagram handle is required.').max(120).optional(),
  address: z.string().trim().min(1, 'Office address is required.').max(600).optional(),
  whatsapp: z.union([z.string().trim().max(40), z.null()]).optional(),
  businessHours: z.union([z.string().trim().max(200), z.null()]).optional(),
  defaultSeoTitle: z.union([z.string().trim().max(180), z.null()]).optional(),
  defaultSeoDescription: z.union([z.string().trim().max(500), z.null()]).optional(),
  homePageDestinationLimit: z.number().int().min(1).max(24).optional(),
  socialLinks: z.array(z.record(z.string(), z.unknown())).optional(),
})

async function ensureSiteSettings() {
  return prisma.websiteSetting.upsert({
    where: { id: 'site-settings' },
    update: {},
    create: { id: 'site-settings' },
  })
}

router.get('/', requirePermission('website_settings', 'view'), async (_req, res) => {
  try {
    const settings = await ensureSiteSettings()
    res.json({ settings })
  } catch (err) {
    console.error('[SiteSettings] Get error:', err)
    res.status(500).json({ error: 'Failed to retrieve site settings.' })
  }
})

router.patch('/', requireAnyPermission([['website_settings', 'edit'], ['website_settings', 'manage']]), async (req, res) => {
  try {
    const parsed = updateSiteSettingsSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid site settings payload.',
      })
      return
    }

    const previous = await ensureSiteSettings()
    const payload = parsed.data

    const updateData: Record<string, unknown> = {}
    if (payload.logoUrl !== undefined) {
      updateData.logoUrl = payload.logoUrl ? payload.logoUrl.trim() : null
    }
    if (payload.brandName !== undefined) updateData.brandName = payload.brandName
    if (payload.tagline !== undefined) updateData.tagline = payload.tagline
    if (payload.phone !== undefined) updateData.phone = payload.phone
    if (payload.email !== undefined) updateData.email = payload.email
    if (payload.instagram !== undefined) updateData.instagram = payload.instagram
    if (payload.address !== undefined) updateData.address = payload.address
    if (payload.whatsapp !== undefined) {
      updateData.whatsapp = payload.whatsapp && payload.whatsapp.length > 0 ? payload.whatsapp : null
    }
    if (payload.businessHours !== undefined) {
      updateData.businessHours =
        payload.businessHours && payload.businessHours.length > 0 ? payload.businessHours : null
    }
    if (payload.defaultSeoTitle !== undefined) {
      updateData.defaultSeoTitle =
        payload.defaultSeoTitle && payload.defaultSeoTitle.length > 0 ? payload.defaultSeoTitle : null
    }
    if (payload.defaultSeoDescription !== undefined) {
      updateData.defaultSeoDescription =
        payload.defaultSeoDescription && payload.defaultSeoDescription.length > 0
          ? payload.defaultSeoDescription
          : null
    }
    if (payload.homePageDestinationLimit !== undefined) {
      updateData.homePageDestinationLimit = payload.homePageDestinationLimit
    }
    if (payload.socialLinks !== undefined) {
      const socialResult = normalizeAndValidateSocialLinks(payload.socialLinks)
      if (socialResult.error) {
        res.status(400).json({ error: socialResult.error })
        return
      }
      updateData.socialLinks = socialResult.links as unknown as Prisma.InputJsonValue
    }

    if (Object.keys(updateData).length === 0) {
      res.json({ settings: previous })
      return
    }

    const settings = await prisma.websiteSetting.update({
      where: { id: 'site-settings' },
      data: updateData,
    })

    const logoChanged = payload.logoUrl !== undefined && settings.logoUrl !== previous.logoUrl
    const socialOnly =
      Object.keys(updateData).length === 1 && payload.socialLinks !== undefined
    const action = logoChanged
      ? settings.logoUrl
        ? 'WEBSITE_LOGO_UPDATED'
        : 'WEBSITE_LOGO_RESTORED_DEFAULT'
      : socialOnly
        ? 'WEBSITE_SOCIAL_LINKS_UPDATED'
        : 'WEBSITE_SETTINGS_UPDATED'

    await recordActivityLog({
      action,
      entityType: 'WebsiteSetting',
      entityId: settings.id,
      description: logoChanged
        ? settings.logoUrl
          ? `Updated public website brand logo to "${settings.logoUrl}".`
          : 'Restored default Escapde Travels brand logo.'
        : socialOnly
          ? 'Updated public website social media links.'
          : 'Updated global website & brand settings.',
      metadata: {
        updatedFields: Object.keys(updateData),
        ...(logoChanged
          ? { previousLogoUrl: previous.logoUrl, logoUrl: settings.logoUrl }
          : {}),
      },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({ settings })
  } catch (err) {
    console.error('[SiteSettings] Update error:', err)
    res.status(500).json({ error: 'Failed to update site settings.' })
  }
})

export default router
