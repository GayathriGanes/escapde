'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Package } from '@/payload-types'
import type { PublicPackage } from '@/lib/travel-data'
import { PackageCard } from './Cards'

export function PackageExplorer({ packages }: { packages: (Package | PublicPackage)[] }) {
  const [query, setQuery] = useState('')
  const [travelType, setTravelType] = useState('')
  const [collection, setCollection] = useState('')
  const [accommodation, setAccommodation] = useState('')
  const [duration, setDuration] = useState('')
  const [budget, setBudget] = useState('')
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('collection')
    if (value) setCollection(value)
  }, [])

  const filtered = useMemo(
    () =>
      packages.filter((item) => {
        const destination =
          item.destination && typeof item.destination === 'object' ? item.destination.name : ''
        if (query && !`${item.title} ${destination}`.toLowerCase().includes(query.toLowerCase()))
          return false
        if (travelType && item.travelType !== travelType) return false
        if (collection && item.collection !== collection) return false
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
    [packages, query, travelType, collection, accommodation, duration, budget],
  )

  const clear = () => {
    setQuery('')
    setTravelType('')
    setCollection('')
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
            setValue={setCollection}
            options={[
              'romance',
              'family',
              'explore',
              'adventure',
              'luxe',
              'escape',
              'cultural',
            ].map((v) => [v, v])}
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
  options: string[][]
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
