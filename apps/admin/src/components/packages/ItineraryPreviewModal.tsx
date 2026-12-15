import React, { useState } from 'react'
import { ExternalLink, Globe } from 'lucide-react'
import type { ApiPackage } from '../../lib/api'
import { CopyUrlButton } from '../ui/CopyUrlButton'
import { Modal } from '../ui/Modal'
import { RichTextContent } from '../ui/RichTextContent'
import { isRichTextEmpty } from '../../lib/richText'
import { getPublicPackageUrl } from '../../lib/publicWebsiteUrl'

interface ItineraryPreviewModalProps {
  pkg: ApiPackage | null
  onClose: () => void
}

export const ItineraryPreviewModal: React.FC<ItineraryPreviewModalProps> = ({
  pkg,
  onClose,
}) => {
  const [openDays, setOpenDays] = useState<number[]>([1])

  if (!pkg) return null

  const days = pkg.itinerary || []
  const allOpen = days.length > 0 && openDays.length === days.length
  const toggleAll = () => setOpenDays(allOpen ? [] : days.map((d) => d.day))
  const toggleDay = (day: number) =>
    setOpenDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    )

  const liveUrl = getPublicPackageUrl(pkg.slug, 'itinerary')

  return (
    <Modal
      isOpen={!!pkg}
      onClose={onClose}
      title={`Public Itinerary Preview: ${pkg.title}`}
      subtitle={`${days.length} Days mapped • ${pkg.destinationName}`}
      maxWidth="4xl"
    >
      <div className="space-y-6 rounded-2xl bg-[#edf1eb] p-6 text-[#153b36]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#986c3d]">
              Detailed itinerary
            </p>
            <h3 className="font-display mt-1 text-3xl font-bold">
              {pkg.days} days, thoughtfully mapped.
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-full border border-[#153b36]/25 bg-white px-4 py-2 text-xs font-semibold text-[#153b36] hover:bg-[#FAF8F4]"
            >
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
            {pkg.status === 'PUBLISHED' &&
              (liveUrl ? (
                <>
                  <CopyUrlButton
                    url={liveUrl}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#153b36]/25 bg-white px-4 py-2 text-xs font-semibold text-[#153b36] hover:bg-[#FAF8F4]"
                  />
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#123a36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b4e49]"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>Open Live Itinerary</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </>
              ) : (
                <span className="inline-flex items-center rounded-full border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-1.5 text-[11px] font-medium text-[#82520F]">
                  Set VITE_PUBLIC_WEBSITE_URL for live link
                </span>
              ))}
          </div>
        </div>

        {days.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-[#60706c]">
            No days have been added to this itinerary yet.
          </div>
        ) : (
          <div className="relative space-y-3 pl-12 before:absolute before:bottom-6 before:left-5 before:top-6 before:w-px before:bg-[#b7c5bf]">
            {days.map((entry) => {
              const expanded = openDays.includes(entry.day)
              return (
                <article
                  key={entry.id}
                  className={`relative rounded-2xl border bg-white transition ${
                    expanded ? 'border-[#1f6f5c] shadow-md' : 'border-transparent'
                  }`}
                >
                  <span
                    className={`absolute -left-11 top-5 z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${
                      expanded ? 'bg-[#1f6f5c] text-white' : 'bg-white text-[#1f6f5c]'
                    }`}
                  >
                    {String(entry.day).padStart(2, '0')}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleDay(entry.day)}
                    className="flex w-full items-start justify-between gap-4 p-5 text-left"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                        Day {String(entry.day).padStart(2, '0')} · {entry.location || pkg.destinationName}
                      </span>
                      <span className="font-display mt-1 block text-xl font-bold text-[#153b36]">
                        {entry.title}
                      </span>
                    </div>
                    <span className="text-xl text-[#986c3d]">{expanded ? '−' : '+'}</span>
                  </button>

                  {expanded && (
                    <div className="border-t border-[#173d3815] px-5 pb-5 pt-4 text-xs space-y-4">
                      {!isRichTextEmpty(entry.description) && (
                        <RichTextContent
                          value={entry.description}
                          className="leading-6 text-[#5d6966]"
                        />
                      )}
                      {entry.meals.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {entry.meals.map((meal) => (
                            <span
                              key={meal}
                              className="rounded-full bg-[#edf1eb] px-3 py-1 text-[11px] font-medium text-[#153b36]"
                            >
                              {meal}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="grid gap-4 md:grid-cols-2 text-[#4f5e5a]">
                        {entry.activities.length > 0 && (
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#986c3d]">
                              Planned activities
                            </p>
                            <ul className="mt-2 space-y-1">
                              {entry.activities.map((a) => (
                                <li key={a.id}>— {a.text}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div className="space-y-2">
                          {entry.transfer && (
                            <p>
                              <strong className="text-[#153b36]">Transfer:</strong> {entry.transfer}
                            </p>
                          )}
                          {entry.accommodation && (
                            <p>
                              <strong className="text-[#153b36]">Stay:</strong> {entry.accommodation}
                            </p>
                          )}
                          {!isRichTextEmpty(entry.notes) && (
                            <div className="space-y-1">
                              <strong className="block text-[#153b36]">Note:</strong>
                              <RichTextContent value={entry.notes} className="leading-5" />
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
        )}

        <div className="flex justify-end border-t border-[#153b36]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-white px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#FAF8F4]"
          >
            Close Preview
          </button>
        </div>
      </div>
    </Modal>
  )
}
