import path from 'path'
import ImageKit, { toFile } from '@imagekit/nodejs'

export const IMAGEKIT_MEDIA_FOLDER = '/escapde-media'
export const IMAGEKIT_BRANDING_FOLDER = `${IMAGEKIT_MEDIA_FOLDER}/branding`

interface ImageKitConfig {
  publicKey: string
  privateKey: string
  urlEndpoint: string
}

let cachedClient: ImageKit | null = null
let cachedKeySignature: string | null = null
const resolvedAssetUrlCache = new Map<string, string>()

function readImageKitConfig(): ImageKitConfig | null {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim() || ''
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim() || ''
  const urlEndpoint = (process.env.IMAGEKIT_URL_ENDPOINT?.trim() || '').replace(/\/$/, '')

  if (!publicKey || !privateKey || !urlEndpoint) {
    return null
  }

  return { publicKey, privateKey, urlEndpoint }
}

export function isImageKitConfigured(): boolean {
  return readImageKitConfig() !== null
}

export function getImageKitUrlEndpoint(): string {
  const cfg = readImageKitConfig()
  if (!cfg) {
    throw new Error('ImageKit is not configured.')
  }
  return cfg.urlEndpoint
}

function getImageKitClient(): ImageKit {
  const cfg = readImageKitConfig()
  if (!cfg) {
    throw new Error('ImageKit environment variables are not configured.')
  }

  const sig = `${cfg.publicKey}:${cfg.urlEndpoint}:${cfg.privateKey.length}`
  if (!cachedClient || cachedKeySignature !== sig) {
    cachedClient = new ImageKit({
      privateKey: cfg.privateKey,
    })
    cachedKeySignature = sig
  }

  return cachedClient
}

export async function uploadMediaToImageKit(input: {
  fileName: string
  buffer: Buffer
  mimeType: string
  folder?: string
  useUniqueFileName?: boolean
  overwriteFile?: boolean
}): Promise<{
  fileId: string
  name: string
  filePath: string
  url: string
  width: number | null
  height: number | null
  size: number
}> {
  const client = getImageKitClient()
  const safeName = path.basename(input.fileName)
  const uploadable = await toFile(input.buffer, safeName, { type: input.mimeType })

  const response = await client.files.upload({
    file: uploadable,
    fileName: safeName,
    folder: input.folder || IMAGEKIT_MEDIA_FOLDER,
    useUniqueFileName: input.useUniqueFileName ?? false,
    overwriteFile: input.overwriteFile ?? false,
  })

  if (!response.url) {
    throw new Error('ImageKit upload completed without returning an asset URL.')
  }

  const finalName = response.name || safeName
  resolvedAssetUrlCache.set(finalName, response.url)

  return {
    fileId: response.fileId || '',
    name: finalName,
    filePath: response.filePath || `${input.folder || IMAGEKIT_MEDIA_FOLDER}/${finalName}`,
    url: response.url,
    width: typeof response.width === 'number' ? response.width : null,
    height: typeof response.height === 'number' ? response.height : null,
    size: typeof response.size === 'number' ? response.size : input.buffer.length,
  }
}

export async function deleteMediaFromImageKit(fileId: string): Promise<void> {
  if (!fileId) return
  try {
    const client = getImageKitClient()
    await client.files.delete(fileId)
  } catch (err) {
    console.error(`[ImageKit] Failed to clean up uploaded fileId "${fileId}":`, err)
  }
}

export function isImageKitAssetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    if (isImageKitConfigured()) {
      const configuredOrigin = new URL(getImageKitUrlEndpoint()).origin
      if (parsed.origin === configuredOrigin) return true
    }
    return parsed.hostname === 'ik.imagekit.io' || parsed.hostname.endsWith('.imagekit.io')
  } catch {
    return false
  }
}

export async function findImageKitAssetByFilename(filename: string): Promise<string | null> {
  const safeName = path.basename(filename)
  if (!safeName) return null

  const cached = resolvedAssetUrlCache.get(safeName)
  if (cached) return cached

  const client = getImageKitClient()
  const escapedName = safeName.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const assets = await client.assets.list({
    searchQuery: `name = "${escapedName}"`,
    limit: 10,
  })

  const matchingFiles = assets.filter(
    (entry): entry is Extract<(typeof assets)[number], { url?: string }> =>
      entry.type !== 'folder' &&
      'url' in entry &&
      entry.name === safeName &&
      typeof entry.url === 'string' &&
      entry.url.length > 0,
  )

  const preferred =
    matchingFiles.find((entry) =>
      typeof entry.filePath === 'string' && entry.filePath.startsWith(`${IMAGEKIT_MEDIA_FOLDER}/`),
    ) || matchingFiles[0]

  if (!preferred || !preferred.url) {
    return null
  }

  if (resolvedAssetUrlCache.size > 500) {
    resolvedAssetUrlCache.clear()
  }
  resolvedAssetUrlCache.set(safeName, preferred.url)
  return preferred.url
}

export function appendImageKitTransformParams(
  assetUrl: string,
  widthParam?: unknown,
  qualityParam?: unknown,
): string {
  const w = Number(widthParam)
  const q = Number(qualityParam)
  const transforms: string[] = []
  if (Number.isFinite(w) && w > 0 && w <= 4000) {
    transforms.push(`w-${Math.round(w)}`)
  }
  if (Number.isFinite(q) && q >= 1 && q <= 100) {
    transforms.push(`q-${Math.round(q)}`)
  }
  if (transforms.length === 0) return assetUrl

  try {
    const parsed = new URL(assetUrl)
    if (!parsed.searchParams.has('tr')) {
      const baseWithoutExistingTr = parsed.toString()
      const separator = parsed.search ? '&' : '?'
      return `${baseWithoutExistingTr}${separator}tr=${transforms.join(',')}`
    }
    return parsed.toString()
  } catch {
    return assetUrl
  }
}
