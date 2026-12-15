import type { Destination } from '@/payload-types'
import type { PublicDestination } from '@/lib/travel-data'

export const EXPERIENCE_OPTIONS: ReadonlyArray<[string, string]> = [
  ['romance', 'Romance'],
  ['family', 'Family'],
  ['explore', 'Explore'],
  ['adventure', 'Adventure'],
  ['luxe', 'Luxe'],
  ['escape', 'Escape'],
  ['cultural', 'Cultural'],
]

export const EXPERIENCE_ALIASES: Record<string, string> = {
  romance: 'romance',
  romantic: 'romance',
  'romantic escapes': 'romance',
  honeymoon: 'romance',
  family: 'family',
  'family getaway': 'family',
  'family get-away': 'family',
  explore: 'explore',
  'friends ride': 'explore',
  adventure: 'adventure',
  'adventure & outdoors': 'adventure',
  'adventure and outdoors': 'adventure',
  luxe: 'luxe',
  luxury: 'luxe',
  'corporate trip': 'luxe',
  escape: 'escape',
  'slow travel': 'escape',
  cultural: 'cultural',
  culture: 'cultural',
}

export function normalizeExperienceKey(raw?: string | null): string {
  if (!raw) return ''
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed || trimmed === 'all') return ''
  return EXPERIENCE_ALIASES[trimmed] ?? trimmed
}

export function getExperienceLabel(key?: string | null): string {
  const normalized = normalizeExperienceKey(key)
  if (!normalized) return ''
  const match = EXPERIENCE_OPTIONS.find(([value]) => value === normalized)
  if (match) return match[1]
  return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}

type DestinationExperienceSource = (Destination | PublicDestination) & {
  packages?: Array<{ collection?: string | null } | null> | null
  tags?: Array<{ tag?: string | null } | string> | null
  pageSections?: PublicDestination['pageSections'] | null
}

export function doesDestinationMatchExperience(
  destination: Destination | PublicDestination,
  rawExperience?: string | null,
): boolean {
  const target = normalizeExperienceKey(rawExperience)
  if (!target) return true

  const source = destination as DestinationExperienceSource

  if (
    Array.isArray(source.packages) &&
    source.packages.some((pkg) => normalizeExperienceKey(pkg?.collection) === target)
  ) {
    return true
  }

  if (Array.isArray(source.tags)) {
    const matchesTag = source.tags.some((entry) => {
      const tagValue = typeof entry === 'string' ? entry : entry?.tag
      return normalizeExperienceKey(tagValue) === target
    })
    if (matchesTag) return true
  }

  if (Array.isArray(source.pageSections)) {
    const matchesSection = source.pageSections.some((section) => {
      if (section.visible === false) return false
      if ((section.sectionType ?? '').toLowerCase() !== 'experiences') return false
      return (section.items ?? []).some((item) => {
        if (item.fieldVisibility?.category !== false && normalizeExperienceKey(item.category) === target) {
          return true
        }
        return normalizeExperienceKey(item.title) === target
      })
    })
    if (matchesSection) return true
  }

  return false
}
