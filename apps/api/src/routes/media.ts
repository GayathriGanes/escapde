import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { Router, type IRouter, type Request, type Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import {
  appendImageKitTransformParams,
  deleteMediaFromImageKit,
  findImageKitAssetByFilename,
  IMAGEKIT_BRANDING_FOLDER,
  IMAGEKIT_MEDIA_FOLDER,
  isImageKitAssetUrl,
  isImageKitConfigured,
  uploadMediaToImageKit,
} from '../lib/imagekit.js'
import { requireAnyPermission, requirePermission } from '../middleware/auth.js'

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
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
])

const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
])

const ALLOWED_GENERAL_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
])

const BRANDING_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
])

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
}

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov'])
const ALLOWED_GENERAL_EXTS = new Set([...ALLOWED_IMAGE_EXTS, ...ALLOWED_VIDEO_EXTS])
const BRANDING_ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg'])
const BRANDING_MAX_BYTES = 5 * 1024 * 1024
const GENERAL_MAX_BYTES = 10 * 1024 * 1024
const VIDEO_MAX_BYTES = 45 * 1024 * 1024

function validateSafeSvgBuffer(buffer: Buffer): { valid: boolean; error?: string } {
  const raw = buffer.toString('utf8').replace(/^\uFEFF/, '').trim()
  if (!raw || !/<svg[\s>]/i.test(raw) || !/<\/svg>\s*$/i.test(raw)) {
    return { valid: false, error: 'Uploaded SVG file does not contain valid SVG markup.' }
  }

  const forbiddenPatterns: Array<[RegExp, string]> = [
    [/<!(doctype|entity)\b/i, 'SVG DOCTYPE and ENTITY declarations are not allowed.'],
    [/<\s*script\b/i, 'SVG script elements are not allowed.'],
    [/<\s*foreignobject\b/i, 'SVG foreignObject elements are not allowed.'],
    [/<\s*(iframe|object|embed|applet)\b/i, 'Embedded active content is not allowed inside SVG files.'],
    [/\bon[a-z0-9_-]+\s*=/i, 'Inline event handlers are not allowed inside SVG files.'],
    [/(?:javascript|vbscript)\s*:/i, 'Executable script URIs are not allowed inside SVG files.'],
    [/data\s*:\s*(?:text\/html|image\/svg\+xml|application\/)/i, 'Active data URIs are not allowed inside SVG files.'],
    [/expression\s*\(/i, 'CSS expressions are not allowed inside SVG files.'],
  ]

  for (const [pattern, message] of forbiddenPatterns) {
    if (pattern.test(raw)) {
      return { valid: false, error: message }
    }
  }

  return { valid: true }
}

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) {
    // Allow minimal valid 1x1 GIF/PNG buffers (>= 8 bytes for PNG/GIF signature)
    if (mimeType === 'image/png' && buffer.length >= 8) {
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      )
    }
    if (mimeType === 'image/gif' && buffer.length >= 6) {
      const header = buffer.subarray(0, 6).toString('ascii')
      return header === 'GIF87a' || header === 'GIF89a'
    }
    return false
  }

  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    )
  }
  if (mimeType === 'image/gif') {
    const header = buffer.subarray(0, 6).toString('ascii')
    return header === 'GIF87a' || header === 'GIF89a'
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    )
  }
  return false
}

function hasValidVideoMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false
  if (mimeType === 'video/mp4' || mimeType === 'video/quicktime') {
    // ISO Base Media File Format: [4-byte size]['ftyp']
    return buffer.subarray(4, 8).toString('ascii') === 'ftyp'
  }
  if (mimeType === 'video/webm') {
    // Matroska / EBML header: 1A 45 DF A3
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    )
  }
  return false
}

const uploadSchema = z.object({
  filename: z.string().trim().min(1, 'Filename is required.'),
  mimeType: z.string().trim().min(1, 'MIME type is required.'),
  alt: z.string().trim().optional(),
  dataBase64: z.string().min(10, 'Image payload is required.'),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  purpose: z.enum(['general', 'branding']).optional().default('general'),
})

export async function serveMediaFileHandler(req: Request, res: Response): Promise<void> {
  const rawName = req.params.filename || ''
  const safeName = path.basename(rawName)
  if (
    !safeName ||
    safeName !== rawName ||
    safeName === '.' ||
    safeName === '..' ||
    rawName.includes('..') ||
    rawName.includes('/') ||
    rawName.includes('\\')
  ) {
    res.status(400).json({ error: 'Invalid media filename.' })
    return
  }

  const ext = path.extname(safeName).toLowerCase()
  const fallbackContentType = MIME_BY_EXT[ext] || 'application/octet-stream'

  const candidates = [
    path.join(API_UPLOADS_DIR, safeName),
    path.join(BACKUP_MEDIA_DIR, safeName),
  ]

  const filePath = candidates.find((candidate) => fs.existsSync(candidate))
  if (filePath) {
    res.setHeader('Content-Type', fallbackContentType)
    res.setHeader('Cache-Control', 'public, max-age=86400')
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    res.sendFile(filePath)
    return
  }

  if (isImageKitConfigured()) {
    try {
      const dbRecord = await prisma.media.findUnique({
        where: { filename: safeName },
        select: { url: true, mimeType: true },
      })

      const isVideoAsset =
        ALLOWED_VIDEO_EXTS.has(ext) ||
        (dbRecord?.mimeType ? ALLOWED_VIDEO_MIME_TYPES.has(dbRecord.mimeType.toLowerCase()) : false)

      if (dbRecord?.url && isImageKitAssetUrl(dbRecord.url)) {
        res.redirect(
          302,
          isVideoAsset
            ? dbRecord.url
            : appendImageKitTransformParams(dbRecord.url, req.query.w, req.query.q),
        )
        return
      }

      const imageKitUrl = await findImageKitAssetByFilename(safeName)
      if (imageKitUrl) {
        res.redirect(
          302,
          isVideoAsset
            ? imageKitUrl
            : appendImageKitTransformParams(imageKitUrl, req.query.w, req.query.q),
        )
        return
      }
    } catch (err) {
      console.error(`[Media] Failed to retrieve "${safeName}" from ImageKit:`, err)
      res.status(502).json({ error: 'Unable to retrieve media asset from ImageKit.' })
      return
    }
  }

  res.status(404).json({ error: 'Media asset not found.' })
}

router.get('/file/:filename', serveMediaFileHandler)

router.get(
  '/',
  requireAnyPermission([
    ['media', 'view'],
    ['destinations', 'create'],
    ['destinations', 'edit'],
    ['packages', 'create'],
    ['packages', 'edit'],
    ['website_content', 'edit'],
    ['website_settings', 'edit'],
    ['journals', 'create'],
    ['journals', 'edit'],
    ['travelogram', 'create'],
    ['travelogram', 'edit'],
  ]),
  async (_req, res) => {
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

router.post('/upload', requirePermission('media', 'create'), async (req, res) => {
  try {
    const parsed = uploadSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid upload payload.' })
      return
    }

    const { filename, mimeType, alt, dataBase64, width, height, purpose } = parsed.data
    const isBranding = purpose === 'branding'
    const normalizedMime = mimeType.toLowerCase()
    const isVideo = !isBranding && ALLOWED_VIDEO_MIME_TYPES.has(normalizedMime)
    const allowedMimes = isBranding ? BRANDING_ALLOWED_MIME_TYPES : ALLOWED_GENERAL_MIME_TYPES
    if (!allowedMimes.has(normalizedMime)) {
      res.status(400).json({
        error: isBranding
          ? 'Logos must be PNG, JPG/JPEG, WebP, or SVG.'
          : 'Only JPEG, PNG, WebP, GIF images and MP4, WebM, MOV videos are supported.',
      })
      return
    }

    const cleanBase64 = dataBase64.replace(/^data:(?:image|video)\/[a-zA-Z0-9+.-]+;base64,/, '')
    const buffer = Buffer.from(cleanBase64, 'base64')
    const maxBytes = isBranding
      ? BRANDING_MAX_BYTES
      : isVideo
        ? VIDEO_MAX_BYTES
        : GENERAL_MAX_BYTES
    if (buffer.length === 0 || buffer.length > maxBytes) {
      res.status(400).json({
        error: isBranding
          ? 'Logo size must be between 1 byte and 5 MB.'
          : isVideo
            ? 'Video size must be between 1 byte and 45 MB.'
            : 'Image size must be between 1 byte and 10 MB.',
      })
      return
    }

    if (normalizedMime === 'image/svg+xml') {
      const svgCheck = validateSafeSvgBuffer(buffer)
      if (!svgCheck.valid) {
        res.status(400).json({ error: svgCheck.error || 'Unsafe or invalid SVG file.' })
        return
      }
    } else if (isVideo) {
      if (!hasValidVideoMagicBytes(buffer, normalizedMime)) {
        res.status(400).json({ error: 'Uploaded file bytes do not match a valid video format.' })
        return
      }
    } else if (!hasValidImageMagicBytes(buffer, normalizedMime)) {
      res.status(400).json({ error: 'Uploaded file bytes do not match a valid image format.' })
      return
    }

    const parsedPath = path.parse(path.basename(filename))
    const sanitizedBase =
      (
        parsedPath.name
          .toLowerCase()
          .replace(/[^a-z0-9-_]+/g, '-')
          .replace(/^-+|-+$/g, '') || (isBranding ? 'logo' : isVideo ? 'video' : 'image')
      ).slice(0, 64)
    const rawExt = parsedPath.ext.toLowerCase()
    const allowedExts = isBranding
      ? BRANDING_ALLOWED_EXTS
      : isVideo
        ? ALLOWED_VIDEO_EXTS
        : ALLOWED_GENERAL_EXTS
    const ext = allowedExts.has(rawExt)
      ? rawExt
      : EXT_BY_MIME[normalizedMime] || (isVideo ? '.mp4' : '.jpg')
    const suffix = crypto.randomBytes(4).toString('hex')
    const storedFilename = isBranding
      ? `logo-${sanitizedBase}-${suffix}${ext}`
      : `${sanitizedBase}-${suffix}${ext}`

    const apiPublicOrigin = (
      process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`
    ).replace(/\/$/, '')

    let finalFilename = storedFilename
    let finalUrl = `${apiPublicOrigin}/uploads/${storedFilename}`
    let finalFilesize = buffer.length
    let finalWidth = width ?? null
    let finalHeight = height ?? null
    let storageProvider: 'imagekit' | 'local' = 'local'
    let uploadedImageKitFileId = ''
    let localTargetPath: string | null = null
    const targetFolder = isBranding ? IMAGEKIT_BRANDING_FOLDER : IMAGEKIT_MEDIA_FOLDER

    if (isImageKitConfigured()) {
      const ikResult = await uploadMediaToImageKit({
        fileName: storedFilename,
        buffer,
        mimeType: normalizedMime,
        folder: targetFolder,
        useUniqueFileName: false,
        overwriteFile: false,
      })
      uploadedImageKitFileId = ikResult.fileId
      finalFilename = ikResult.name
      finalUrl = ikResult.url
      finalFilesize = ikResult.size
      finalWidth = finalWidth ?? ikResult.width
      finalHeight = finalHeight ?? ikResult.height
      storageProvider = 'imagekit'
    } else {
      localTargetPath = path.join(API_UPLOADS_DIR, storedFilename)
      fs.writeFileSync(localTargetPath, buffer)
    }

    let media
    try {
      media = await prisma.media.create({
        data: {
          id: crypto.randomUUID(),
          filename: finalFilename,
          mimeType: normalizedMime,
          filesize: finalFilesize,
          width: finalWidth,
          height: finalHeight,
          url: finalUrl,
          alt: alt?.trim() || parsedPath.name.replace(/[-_]+/g, ' '),
        },
      })
    } catch (dbErr) {
      if (uploadedImageKitFileId) {
        await deleteMediaFromImageKit(uploadedImageKitFileId)
      }
      if (localTargetPath && fs.existsSync(localTargetPath)) {
        fs.unlinkSync(localTargetPath)
      }
      throw dbErr
    }

    await recordActivityLog({
      action: isBranding ? 'BRANDING_LOGO_UPLOADED' : 'MEDIA_UPLOADED',
      entityType: 'Media',
      entityId: media.id,
      description: `Uploaded ${isBranding ? 'brand logo' : 'media asset'} "${media.filename}" (${Math.round(media.filesize / 1024)} KB) to ${storageProvider === 'imagekit' ? `ImageKit (${targetFolder})` : 'local storage'}.`,
      metadata: {
        purpose,
        storage: storageProvider,
        folder: storageProvider === 'imagekit' ? targetFolder : null,
      },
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
