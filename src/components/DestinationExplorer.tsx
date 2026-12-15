'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import type { Destination } from '@/payload-types'
import type { PublicDestination } from '@/lib/travel-data'
import {
  doesDestinationMatchExperience,
  EXPERIENCE_OPTIONS,
  getExperienceLabel,
  normalizeExperienceKey,
} from '@/lib/experiences'
import { DestinationCard } from './Cards'

export function DestinationExplorer({
  destinations,
  initialType = '',
  initialExperience = '',
}: {
  destinations: (Destination | PublicDestination)[]
  initialType?: string
  initialExperience?: string
}) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState(initialType)
  const [experience, setExperience] = useState(() => normalizeExperienceKey(initialExperience))

  useEffect(() => {
    setExperience(normalizeExperienceKey(initialExperience))
  }, [initialExperience])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search)
      setExperience(normalizeExperienceKey(params.get('experience') ?? params.get('collection')))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (experience) {
      url.searchParams.set('experience', experience)
      url.searchParams.delete('collection')
    } else {
      url.searchParams.delete('experience')
      url.searchParams.delete('collection')
    }
    const nextSearch = url.search
    if (nextSearch !== window.location.search) {
      window.history.replaceState(null, '', `${url.pathname}${nextSearch}${url.hash}`)
    }
  }, [experience])

  const filtered = useMemo(
    () =>
      destinations.filter(
        (item) =>
          (!type || item.type === type) &&
          (!experience || doesDestinationMatchExperience(item, experience)) &&
          (!query ||
            `${item.name} ${item.countryOrRegion} ${item.category}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ),
    [destinations, experience, query, type],
  )

  const experienceLabel = getExperienceLabel(experience)

  return (
    <>
      <div className="flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap rounded-full bg-[#edf1eb] p-1">
          {[
            ['', 'All'],
            ['domestic', 'Domestic'],
            ['international', 'International'],
            ['european', 'European countries'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${type === value ? 'bg-[#123a36] text-white' : 'text-[#53635f]'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            className="field sm:w-48"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            aria-label="Filter by experience"
          >
            <option value="">All experiences</option>
            {EXPERIENCE_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <input
            className="field sm:w-56 md:w-64"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search destinations"
            aria-label="Search destinations"
          />
        </div>
      </div>

      {experience && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#123a36]/10 bg-[#edf1eb] px-5 py-3.5 text-sm text-[#123a36]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#123a36] px-3 py-1 text-xs font-semibold tracking-wide text-white uppercase">
              {experienceLabel}
            </span>
            <span className="font-medium">
              {filtered.length === 1
                ? '1 matching country'
                : `${filtered.length} matching countries`}{' '}
              — select a country to view {experienceLabel.toLowerCase()} packages.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/experiences"
              className="font-semibold text-[#123a36] underline underline-offset-4 hover:text-[#1b524c]"
            >
              Change experience
            </Link>
            <button
              type="button"
              onClick={() => setExperience('')}
              className="font-semibold text-[#53635f] underline underline-offset-4 hover:text-[#123a36]"
            >
              Show all destinations
            </button>
          </div>
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="mt-9 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <DestinationCard
              key={item.id}
              destination={item}
              href={
                experience
                  ? `/destinations/${item.slug}?experience=${encodeURIComponent(experience)}`
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <div className="mt-9 rounded-3xl bg-white p-10 text-center shadow-sm">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#53635f] uppercase">
            No matching destinations
          </p>
          <h2 className="mt-3 font-serif text-2xl text-[#123a36]">
            {experience
              ? `No countries are currently matched with ${experienceLabel}.`
              : 'No destinations match your current filters.'}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#53635f]">
            {experience
              ? `We can still craft a bespoke ${experienceLabel.toLowerCase()} itinerary in any country you have in mind, or you can browse all destinations.`
              : 'Try clearing your search or region filters to see all available destinations.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setType('')
                setExperience('')
                setQuery('')
              }}
              className="btn-secondary"
            >
              View all destinations
            </button>
            <Link href="/experiences" className="btn-secondary">
              Back to experiences
            </Link>
            <Link href="/plan-your-trip" className="btn-primary">
              Plan a custom trip
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
