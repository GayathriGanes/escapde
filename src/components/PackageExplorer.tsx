'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Package } from '@/payload-types'
import type { PublicPackage } from '@/lib/travel-data'
import { EXPERIENCE_OPTIONS, normalizeExperienceKey } from '@/lib/experiences'
import { PackageCard } from './Cards'

function normalizeExperienceSelection(raw?: string | null): string {
  const normalized = normalizeExperienceKey(raw)
  if (!normalized) return ''
  return EXPERIENCE_OPTIONS.some(([value]) => value === normalized) ? normalized : ''
}

function normalizeCountrySelection(raw?: string | null): string {
  return raw?.trim().toLowerCase() ?? ''
}

export function PackageExplorer({
  packages,
  initialCollection = '',
  initialCountry = '',
}: {
  packages: (Package | PublicPackage)[]
  initialCollection?: string
  initialCountry?: string
}) {
  const [query, setQuery] = useState('')
  const [travelType, setTravelType] = useState('')
  const [collection, setCollection] = useState(() =>
    normalizeExperienceSelection(initialCollection),
  )
  const [country, setCountry] = useState(() => normalizeCountrySelection(initialCountry))
  const [accommodation, setAccommodation] = useState('')
  const [duration, setDuration] = useState('')
  const [budget, setBudget] = useState('')

  useEffect(() => {
    setCollection(normalizeExperienceSelection(initialCollection))
  }, [initialCollection])

  useEffect(() => {
    setCountry(normalizeCountrySelection(initialCountry))
  }, [initialCountry])

  const countryOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const item of packages) {
      const dest =
        item.destination && typeof item.destination === 'object' ? item.destination : null
      if (!dest?.name) continue
      const key = (dest.slug || dest.name).trim().toLowerCase()
      if (!map.has(key)) {
        map.set(key, dest.name)
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [packages])

  const syncFiltersUrl = (nextCollection: string, nextCountry: string) => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (nextCollection) {
      url.searchParams.set('collection', nextCollection)
      url.searchParams.delete('experience')
    } else {
      url.searchParams.delete('collection')
      url.searchParams.delete('experience')
    }
    if (nextCountry) {
      url.searchParams.set('destination', nextCountry)
      url.searchParams.delete('country')
    } else {
      url.searchParams.delete('destination')
      url.searchParams.delete('country')
    }
    if (url.search !== window.location.search) {
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search)
      setCollection(
        normalizeExperienceSelection(params.get('collection') ?? params.get('experience')),
      )
      setCountry(normalizeCountrySelection(params.get('destination') ?? params.get('country')))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleCollectionChange = (nextValue: string) => {
    const normalized = normalizeExperienceSelection(nextValue)
    setCollection(normalized)
    syncFiltersUrl(normalized, country)
  }

  const handleCountryChange = (nextValue: string) => {
    const normalized = normalizeCountrySelection(nextValue)
    setCountry(normalized)
    syncFiltersUrl(collection, normalized)
  }

  const filtered = useMemo(
    () =>
      packages.filter((item) => {
        const destObj =
          item.destination && typeof item.destination === 'object' ? item.destination : null
        const destinationName = destObj?.name ?? ''
        const destinationSlug = destObj?.slug ?? ''
        if (
          query &&
          !`${item.title} ${destinationName}`.toLowerCase().includes(query.toLowerCase())
        )
          return false
        if (travelType && item.travelType !== travelType) return false
        if (collection && normalizeExperienceKey(item.collection) !== collection) return false
        if (
          country &&
          destinationSlug.toLowerCase() !== country &&
          destinationName.toLowerCase() !== country
        )
          return false
        if (accommodation && item.accommodationCategory !== accommodation) return false
        if (duration === 'short' && item.days > 5) return false
        if (duration === 'long' && item.days <= 5) return false
        if (budget) {
          const price = (item as PublicPackage).showPrice !== false ? item.startingPrice : null
          if (price === null || price <= 0) return false
          if (budget === 'under50' && price >= 50000) return false
          if (budget === '50to100' && (price < 50000 || price > 100000)) return false
          if (budget === 'over100' && price <= 100000) return false
        }
        return true
      }),
    [packages, query, travelType, collection, country, accommodation, duration, budget],
  )

  const clear = () => {
    setQuery('')
    setTravelType('')
    setCollection('')
    setCountry('')
    syncFiltersUrl('', '')
    setAccommodation('')
    setDuration('')
    setBudget('')
  }

  return (
    <div>
      <div className="rounded-[1.5rem] border border-[#173d3820] bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <label className="filter-label">
            Search
            <input
              className="field"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Package or destination"
            />
          </label>
          <Select
            label="Country / Destination"
            value={country}
            setValue={handleCountryChange}
            options={countryOptions}
          />
          <Select
            label="Domestic / international"
            value={travelType}
            setValue={setTravelType}
            options={[
              ['domestic', 'Domestic'],
              ['international', 'International'],
            ]}
          />
          <Select
            label="Experience"
            value={collection}
            setValue={handleCollectionChange}
            options={EXPERIENCE_OPTIONS}
          />
          <Select
            label="Accommodation"
            value={accommodation}
            setValue={setAccommodation}
            options={[
              ['smart', 'Smart & Affordable'],
              ['comfort', 'Comfort & Convenience'],
              ['premium', 'Premium Experiences'],
            ]}
          />
          <Select
            label="Duration"
            value={duration}
            setValue={setDuration}
            options={[
              ['short', 'Up to 5 days'],
              ['long', '6+ days'],
            ]}
          />
          <Select
            label="Budget"
            value={budget}
            setValue={setBudget}
            options={[
              ['under50', 'Under ₹50,000'],
              ['50to100', '₹50,000–₹1,00,000'],
              ['over100', 'Over ₹1,00,000'],
            ]}
          />
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-[#173d3815] pt-4">
          <p className="text-sm text-[#63706c]">
            {filtered.length} matching journey{filtered.length === 1 ? '' : 's'}
          </p>
          <button onClick={clear} className="text-sm font-semibold text-[#986c3d]">
            Clear filters
          </button>
        </div>
      </div>
      {filtered.length ? (
        <div className="mt-9 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <PackageCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="mt-9 rounded-[1.5rem] bg-[#edf1eb] p-12 text-center">
          <h3 className="font-display text-3xl text-[#153b36]">No journeys match yet</h3>
          <p className="mt-2 text-[#62706c]">Clear a filter or tell us what you have in mind.</p>
        </div>
      )}
    </div>
  )
}

function Select({
  label,
  value,
  setValue,
  options,
}: {
  label: string
  value: string
  setValue: (value: string) => void
  options: ReadonlyArray<readonly string[]>
}) {
  return (
    <label className="filter-label">
      {label}
      <select className="field capitalize" value={value} onChange={(e) => setValue(e.target.value)}>
        <option value="">All</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}
