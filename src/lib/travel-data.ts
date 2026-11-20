import { unstable_cache } from 'next/cache'
import type { Destination, Package, SiteSetting } from '@/payload-types'

const LIVE_API_BASE = 'https://fit-grace-95694995.figma.site'

async function fetchCollectionAll<T>(collection: string, sortParam?: string): Promise<T[]> {
  const items: T[] = []
  let page = 1
  let hasNextPage = true

  while (hasNextPage) {
    const url = new URL(`/api/${collection}`, LIVE_API_BASE)
    url.searchParams.set('limit', '100')
    url.searchParams.set('page', String(page))
    url.searchParams.set('depth', '2')
    if (sortParam) {
      url.searchParams.set('sort', sortParam)
    }

    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) {
      throw new Error(
        `Failed to fetch collection "${collection}" (page ${page}): ${res.status} ${res.statusText}`,
      )
    }
    const data = await res.json()
    if (Array.isArray(data.docs)) {
      items.push(...(data.docs as T[]))
    } else {
      throw new Error(
        `Invalid response structure for collection "${collection}": missing "docs" array`,
      )
    }
    hasNextPage = Boolean(data.hasNextPage)
    page += 1
  }

  return items
}

async function fetchBySlug<T>(collection: string, slug: string): Promise<T | null> {
  const url = new URL(`/api/${collection}`, LIVE_API_BASE)
  url.searchParams.set('where[slug][equals]', slug)
  url.searchParams.set('depth', '2')
  url.searchParams.set('limit', '1')

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new Error(
      `Failed to fetch "${collection}" by slug "${slug}": ${res.status} ${res.statusText}`,
    )
  }
  const data = await res.json()
  return (data.docs?.[0] as T) ?? null
}

async function fetchGlobal<T>(slug: string): Promise<T> {
  const url = new URL(`/api/globals/${slug}`, LIVE_API_BASE)
  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new Error(`Failed to fetch global "${slug}": ${res.status} ${res.statusText}`)
  }
  return (await res.json()) as T
}

export const getDestinations = unstable_cache(
  async (): Promise<Destination[]> => {
    const docs = await fetchCollectionAll<Destination>('destinations', 'name')
    return docs.sort((a, b) => a.name.localeCompare(b.name))
  },
  ['destinations'],
  { tags: ['destinations'] },
)

export const getPackages = unstable_cache(
  async (): Promise<Package[]> => {
    const docs = await fetchCollectionAll<Package>('packages', 'title')
    return docs.sort((a, b) => a.title.localeCompare(b.title))
  },
  ['packages'],
  { tags: ['packages'] },
)

export async function getDestination(slug: string): Promise<Destination | null> {
  return unstable_cache(
    () => fetchBySlug<Destination>('destinations', slug),
    ['destination', slug],
    { tags: ['destinations', `destinations:${slug}`] },
  )()
}

export async function getPackage(slug: string): Promise<Package | null> {
  return unstable_cache(
    () => fetchBySlug<Package>('packages', slug),
    ['package', slug],
    { tags: ['packages', `packages:${slug}`] },
  )()
}

export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSetting> => {
    return fetchGlobal<SiteSetting>('site-settings')
  },
  ['site-settings'],
  { tags: ['site-settings'] },
)
