import type { DestinationType } from '../../lib/api'

export const DESTINATION_TYPE_OPTIONS: Array<{ value: DestinationType; label: string }> = [
  { value: 'domestic', label: 'Domestic' },
  { value: 'international', label: 'International' },
  { value: 'european', label: 'European countries' },
]

export const COMMON_COUNTRIES = [
  'India',
  'Karnataka, India',
  'Tamil Nadu, India',
  'Switzerland',
  'France',
  'Italy',
  'Spain',
  'Austria',
  'Germany',
  'Greece',
  'Norway',
  'Portugal',
  'United Kingdom',
  'Europe',
  'Indonesia',
  'Thailand',
  'Singapore',
  'United Arab Emirates',
  'Maldives',
  'Indian Ocean',
  'Southeast Asia',
  'Japan',
  'Vietnam',
  'Sri Lanka',
  'Mauritius',
  'Seychelles',
  'Australia',
  'New Zealand',
]

export const SUGGESTED_TAGS = [
  'Honeymoon',
  'Family Friendly',
  'Luxury',
  'Scenic Rail',
  'Beaches',
  'Hill Station',
  'Heritage',
  'Adventure',
  'Slow Travel',
  'Island Escape',
  'City Break',
  'Alpine',
  'Wellness',
  'Culinary',
]

export function formatDestinationTypeLabel(type: DestinationType | string): string {
  switch (type.toLowerCase()) {
    case 'domestic':
      return 'Domestic'
    case 'european':
      return 'European countries'
    case 'international':
    default:
      return 'International'
  }
}

export function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function getPublicWebsiteBaseUrl(): string {
  return (import.meta.env.VITE_PUBLIC_WEBSITE_URL as string | undefined) || 'http://localhost:3000'
}
