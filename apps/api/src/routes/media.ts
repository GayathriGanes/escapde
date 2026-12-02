import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { Router, type IRouter, type Request, type Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { requireSuperAdmin } from '../middleware/auth.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const API_UPLOADS_DIR = path.resolve(__dirname, '../../uploads')
const BACKUP_MEDIA_DIR = path.resolve(__dirname, '../../../../backups/media-assets')

if (!fs.existsSync(API_UPLOADS_DIR)) {
  fs.mkdirSync(API_UPLOADS_DIR, { recursive: true })
}

const router: IRouter = Router()

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
])

const uploadSchema = z.object({
  filename: z.string().trim().min(1, 'Filename is required.'),
  mimeType: z.string().trim().min(1, 'MIME type is required.'),
  alt: z.string().trim().optional(),
  dataBase64: z.string().min(10, 'Image payload is required.'),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
})

export function serveMediaFileHandler(req: Request, res: Response): void {
  const rawName = req.params.filename || ''
  const safeName = path.basename(rawName)
  if (!safeName || safeName !== rawName) {
    res.status(400).json({ error: 'Invalid media filename.' })
    return
  }

  const candidates = [
    path.join(API_UPLOADS_DIR, safeName),
    path.join(BACKUP_MEDIA_DIR, safeName),
  ]

  const filePath = candidates.find((candidate) => fs.existsSync(candidate))
  if (!filePath) {
    res.status(404).json({ error: 'Media asset not found.' })
    return
  }

  const ext = path.extname(safeName).toLowerCase()
  res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream')
  res.setHeader('Cache-Control', 'public, max-age=86400')
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
  res.sendFile(filePath)
}

router.get('/file/:filename', serveMediaFileHandler)

router.get('/', requireSuperAdmin, async (_req, res) => {
  try {
    const items = await prisma.media.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json({ media: items })
  } catch (err) {
    console.error('[Media] Failed to fetch media list:', err)
    res.status(500).json({ error: 'Failed to load media library.' })
  }
})

router.post('/upload', requireSuperAdmin, async (req, res) => {
  try {
    const parsed = uploadSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid upload payload.' })
      return
    }

    const { filename, mimeType, alt, dataBase64, width, height } = parsed.data
    const normalizedMime = mimeType.toLowerCase()
    if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
      res.status(400).json({ error: 'Only JPEG, PNG, WebP, and GIF images are supported.' })
      return
    }

    const cleanBase64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
    const buffer = Buffer.from(cleanBase64, 'base64')
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be between 1 byte and 10 MB.' })
      return
    }

    const parsedPath = path.parse(path.basename(filename))
    const sanitizedBase = parsedPath.name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'image'
    const ext = parsedPath.ext.toLowerCase() || (normalizedMime === 'image/png' ? '.png' : '.jpg')
    const suffix = crypto.randomBytes(4).toString('hex')
    const storedFilename = `${sanitizedBase}-${suffix}${ext}`
    const targetPath = path.join(API_UPLOADS_DIR, storedFilename)

    fs.writeFileSync(targetPath, buffer)

    const apiPublicOrigin = (
      process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`
    ).replace(/\/$/, '')

    const media = await prisma.media.create({
      data: {
        id: crypto.randomUUID(),
        filename: storedFilename,
        mimeType: normalizedMime,
        filesize: buffer.length,
        width: width ?? null,
        height: height ?? null,
        url: `${apiPublicOrigin}/uploads/${storedFilename}`,
        alt: alt?.trim() || parsedPath.name.replace(/[-_]+/g, ' '),
      },
    })

    await recordActivityLog({
      action: 'MEDIA_UPLOADED',
      entityType: 'Media',
      entityId: media.id,
      description: `Uploaded new media asset "${media.filename}" (${Math.round(media.filesize / 1024)} KB).`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.status(201).json({ media })
  } catch (err) {
    console.error('[Media] Upload error:', err)
    res.status(500).json({ error: 'Failed to store uploaded image.' })
  }
})

export default router
