'use client'

import { useState } from 'react'
import type { Package } from '@/payload-types'
import type { PublicPackage } from '@/lib/travel-data'
import { RichTextContent } from '@/components/RichTextContent'
import { isRichTextEmpty } from '@/lib/rich-text'

export function Itinerary({ item }: { item: Package | PublicPackage }) {
  const [open, setOpen] = useState<number[]>([1])
  const allOpen = open.length === item.itinerary.length
  const toggleAll = () => setOpen(allOpen ? [] : item.itinerary.map((day) => day.day))
  const toggle = (day: number) =>
    setOpen((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day],
    )

  return (
    <section id="itinerary" className="section-shell bg-[#edf1eb]">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Detailed itinerary</p>
            <h2 className="section-title mt-3">{item.days} days, thoughtfully mapped.</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={toggleAll} className="btn-secondary">
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
            <a href={`/packages/${item.slug}/itinerary.pdf`} className="btn-primary">
              Download itinerary PDF
            </a>
          </div>
        </div>
        <div className="relative mt-10 grid gap-4 before:absolute before:bottom-8 before:left-[27px] before:top-8 before:w-px before:bg-[#b7c5bf]">
          {item.itinerary.map((entry) => {
            const expanded = open.includes(entry.day)
            return (
              <article
                key={entry.id}
                className={`relative ml-14 rounded-[1.5rem] border bg-white transition ${expanded ? 'border-[#1f6f5c] shadow-lg' : 'border-transparent'}`}
              >
                <span
                  className={`absolute -left-[58px] top-6 z-10 grid size-9 place-items-center rounded-full text-xs font-bold ${expanded ? 'bg-[#1f6f5c] text-white' : 'bg-white text-[#1f6f5c]'}`}
                >
                  {String(entry.day).padStart(2, '0')}
                </span>
                <button
                  className="flex w-full items-start justify-between gap-5 p-5 text-left md:p-7"
                  onClick={() => toggle(entry.day)}
                  aria-expanded={expanded}
                >
                  <span>
                    <span className="eyebrow">
                      Day {String(entry.day).padStart(2, '0')} · {entry.location}
                    </span>
                    <span className="font-display mt-2 block text-2xl text-[#153b36]">
                      {entry.title}
                    </span>
                  </span>
                  <span className="text-2xl text-[#986c3d]">{expanded ? '−' : '+'}</span>
                </button>
                {expanded && (
                  <div className="border-t border-[#173d3815] px-5 pb-7 pt-5 md:px-7">
                    <RichTextContent
                      value={entry.description}
                      className="leading-7 text-[#5d6966]"
                    />
                    {!!entry.meals?.length && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {entry.meals.map((meal) => (
                          <span key={meal} className="tag">
                            {meal}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-6 grid gap-6 md:grid-cols-2">
                      <div>
                        <p className="eyebrow">Planned activities</p>
                        <ul className="mt-3 grid gap-2 text-sm text-[#4f5e5a]">
                          {entry.activities?.map((activity) => (
                            <li key={activity.id}>— {activity.text}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="grid gap-4 text-sm text-[#4f5e5a]">
                        {entry.transfer && (
                          <p>
                            <strong className="text-[#153b36]">Transfer</strong>
                            <br />
                            {entry.transfer}
                          </p>
                        )}
                        {entry.accommodation && (
                          <p>
                            <strong className="text-[#153b36]">Stay</strong>
                            <br />
                            {entry.accommodation}
                          </p>
                        )}
                        {!isRichTextEmpty(entry.notes) && (
                          <div>
                            <strong className="text-[#153b36]">Note</strong>
                            <RichTextContent value={entry.notes} className="mt-1 leading-6" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
