'use client'

const LIVE_MEDIA_BASE = 'https://fit-grace-95694995.figma.site'
const PAYLOAD_FILE_PATH_PATTERN = /^\/(?!\/)(?:.+\/)?api\/[^/]+\/file\/.+$/

export default function figmaNextImageLoader({
  src,
  width,
  quality,
}: {
  src: string
  width: number
  quality?: number
}): string {
  const [pathname, search = ''] = src.split('?')
  const searchParams = new URLSearchParams(search)

  if (width) {
    searchParams.set('w', String(width))
  }
  if (quality !== undefined) {
    searchParams.set('q', String(quality))
  }

  const queryString = searchParams.toString()
  const querySuffix = queryString ? `?${queryString}` : ''

  if (PAYLOAD_FILE_PATH_PATTERN.test(pathname) || pathname.startsWith('/api/media/file/')) {
    return `${LIVE_MEDIA_BASE}${pathname}${querySuffix}`
  }

  return `${pathname}${querySuffix}`
}
