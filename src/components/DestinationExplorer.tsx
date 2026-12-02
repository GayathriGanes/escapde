'use client'

import { useMemo, useState } from 'react'
import type { Destination } from '@/payload-types'
import type { PublicDestination } from '@/lib/travel-data'
import { DestinationCard } from './Cards'

export function DestinationExplorer({
  destinations,
  initialType = '',
}: {
  destinations: (Destination | PublicDestination)[]
  initialType?: string
}) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState(initialType)
  const filtered = useMemo(
    () =>
      destinations.filter(
        (item) =>
          (!type || item.type === type) &&
          (!query ||
            `${item.name} ${item.countryOrRegion} ${item.category}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ),
    [destinations, query, type],
  )
  return (
    <>
      <div className="flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap rounded-full bg-[#edf1eb] p-1">
          {[
            ['', 'All'],
            ['domestic', 'Domestic'],
            ['international', 'International'],
            ['european', 'European countries'],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setType(value)}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${type === value ? 'bg-[#123a36] text-white' : 'text-[#53635f]'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          className="field md:max-w-xs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search destinations"
          aria-label="Search destinations"
        />
      </div>
      <div className="mt-9 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => (
          <DestinationCard key={item.id} destination={item} />
        ))}
      </div>
    </>
  )
}
