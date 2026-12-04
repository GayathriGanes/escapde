'use client'

const API_MEDIA_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')
const PAYLOAD_FILE_PATH_PATTERN = /^\/(?!\/)(?:.+\/)?api\/[^/]+\/file\/.+$/
const UPLOADS_PATH_PATTERN = /^\/uploads\/.+$/

export default function figmaNextImageLoader({
  src,
  width,
  quality,
}: {
  src: string
  width: number
  quality?: number
}): string {
  const [baseUrlOrPath, search = ''] = src.split('?')
  const searchParams = new URLSearchParams(search)

  if (width) {
    searchParams.set('w', String(width))
  }
  if (quality !== undefined) {
    searchParams.set('q', String(quality))
  }

  const queryString = searchParams.toString()
  const querySuffix = queryString ? `?${queryString}` : ''

  if (baseUrlOrPath.includes('ik.imagekit.io')) {
    const ikParams = new URLSearchParams(search)
    ikParams.delete('w')
    ikParams.delete('q')
    const trParts: string[] = []
    if (width) trParts.push(`w-${width}`)
    if (quality !== undefined) trParts.push(`q-${quality}`)

    const existingQuery = ikParams.toString()
    const hasTr = ikParams.has('tr')
    if (trParts.length > 0 && !hasTr) {
      const sep = existingQuery ? '&' : '?'
      return `${baseUrlOrPath}${existingQuery ? `?${existingQuery}` : ''}${sep}tr=${trParts.join(',')}`
    }
    return existingQuery ? `${baseUrlOrPath}?${existingQuery}` : baseUrlOrPath
  }

  if (
    API_MEDIA_BASE &&
    (PAYLOAD_FILE_PATH_PATTERN.test(baseUrlOrPath) ||
      baseUrlOrPath.startsWith('/api/media/file/') ||
      UPLOADS_PATH_PATTERN.test(baseUrlOrPath))
  ) {
    return `${API_MEDIA_BASE}${baseUrlOrPath}${querySuffix}`
  }

  return `${baseUrlOrPath}${querySuffix}`
}
