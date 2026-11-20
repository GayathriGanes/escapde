import { unstable_cache } from 'next/cache'
import type { Destination, Package, SiteSetting } from '@/payload-types'
import { findBySlug, getPayloadClient } from '@/lib/payload'

export const getDestinations = unstable_cache(
  async (): Promise<Destination[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'destinations',
      overrideAccess: false,
      depth: 2,
      limit: 100,
      sort: 'name',
    })
    return result.docs
  },
  ['destinations'],
  { tags: ['destinations'] },
)

export const getPackages = unstable_cache(
  async (): Promise<Package[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'packages',
      overrideAccess: false,
      depth: 2,
      limit: 100,
      sort: 'title',
    })
    return result.docs
  },
  ['packages'],
  { tags: ['packages'] },
)

export async function getDestination(slug: string) {
  return unstable_cache(
    () => findBySlug('destinations', slug, { depth: 2 }),
    ['destination', slug],
    { tags: ['destinations', `destinations:${slug}`] },
  )()
}

export async function getPackage(slug: string) {
  return unstable_cache(() => findBySlug('packages', slug, { depth: 2 }), ['package', slug], {
    tags: ['packages', `packages:${slug}`],
  })()
}

export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSetting> => {
    const payload = await getPayloadClient()
    return payload.findGlobal({ slug: 'site-settings', overrideAccess: false, depth: 1 })
  },
  ['site-settings'],
  { tags: ['site-settings'] },
)
