import { Router, type IRouter } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { requireSuperAdmin } from '../middleware/auth.js'

const router: IRouter = Router()
router.use(requireSuperAdmin)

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
  logoUrl: z.union([logoUrlSchema, z.null()]),
})

async function ensureSiteSettings() {
  return prisma.websiteSetting.upsert({
    where: { id: 'site-settings' },
    update: {},
    create: { id: 'site-settings' },
  })
}

router.get('/', async (_req, res) => {
  try {
    const settings = await ensureSiteSettings()
    res.json({ settings })
  } catch (err) {
    console.error('[SiteSettings] Get error:', err)
    res.status(500).json({ error: 'Failed to retrieve site settings.' })
  }
})

router.patch('/', async (req, res) => {
  try {
    const parsed = updateSiteSettingsSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid site settings payload.',
      })
      return
    }

    const previous = await ensureSiteSettings()
    const nextLogoUrl = parsed.data.logoUrl ? parsed.data.logoUrl.trim() : null

    const settings = await prisma.websiteSetting.update({
      where: { id: 'site-settings' },
      data: {
        logoUrl: nextLogoUrl,
      },
    })

    await recordActivityLog({
      action: nextLogoUrl ? 'WEBSITE_LOGO_UPDATED' : 'WEBSITE_LOGO_RESTORED_DEFAULT',
      entityType: 'WebsiteSetting',
      entityId: settings.id,
      description: nextLogoUrl
        ? `Updated public website brand logo to "${nextLogoUrl}".`
        : 'Restored default Escapde Travels brand logo.',
      metadata: {
        previousLogoUrl: previous.logoUrl,
        logoUrl: settings.logoUrl,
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
