import React from 'react'
import { ExternalLink, EyeOff, Globe } from 'lucide-react'
import type { ApiPackage, ApiPackageSection } from '../../lib/api'
import { StatusBadge } from '../ui/Badge'
import { CopyUrlButton } from '../ui/CopyUrlButton'
import { Modal } from '../ui/Modal'
import { RichTextContent } from '../ui/RichTextContent'
import { isRichTextEmpty } from '../../lib/richText'
import { getPublicPackageUrl } from '../../lib/publicWebsiteUrl'

interface PackagePreviewModalProps {
  pkg: ApiPackage | null
  onClose: () => void
  onEdit?: (pkg: ApiPackage) => void
}

function getPreviewSections(pkg: ApiPackage): ApiPackageSection[] {
  const sections: ApiPackageSection[] = pkg.packageSections?.length
    ? [...pkg.packageSections].sort((a, b) => a.order - b.order)
    : [
        {
          id: 'predef-highlights',
          sectionType: 'highlights',
          kind: 'predefined',
          title: 'Trip Highlights',
          visible: true,
          order: 1,
          points: pkg.highlights,
        },
        {
          id: 'predef-inclusions',
          sectionType: 'inclusions',
          kind: 'predefined',
          title: 'Inclusions',
          visible: true,
          order: 2,
          points: pkg.inclusions,
        },
        {
          id: 'predef-exclusions',
          sectionType: 'exclusions',
          kind: 'predefined',
          title: 'Exclusions',
          visible: true,
          order: 3,
          points: pkg.exclusions,
        },
        {
          id: 'predef-notes',
          sectionType: 'notes',
          kind: 'predefined',
          title: 'Important Notes',
          visible: true,
          order: 4,
          points: pkg.importantNotes,
        },
        {
          id: 'predef-accommodation',
          sectionType: 'accommodation',
          kind: 'predefined',
          title: 'Accommodation & Stays',
          visible: true,
          order: 5,
          points: [],
        },
      ]

  return sections.filter((sec) => {
    if (!sec.visible) return false
    if (sec.sectionType === 'accommodation') return pkg.accommodation.length > 0
    if (sec.sectionType === 'notes') return true
    if (sec.sectionType === 'custom') return sec.title.trim().length > 0 && sec.points.length > 0
    return sec.points.length > 0
  })
}

export const PackagePreviewModal: React.FC<PackagePreviewModalProps> = ({
  pkg,
  onClose,
  onEdit,
}) => {
  if (!pkg) return null

  const liveUrl = getPublicPackageUrl(pkg.slug)
  const isPublished = pkg.status === 'PUBLISHED'

  return (
    <Modal
      isOpen={!!pkg}
      onClose={onClose}
      title={`Public Package Preview: ${pkg.title}`}
      subtitle={`/packages/${pkg.slug}`}
      maxWidth="4xl"
    >
      <div className="space-y-6 text-[#29271F]">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={pkg.status} />
            <span className="rounded-md bg-[#FFFDFC] border border-[#DDD6CB] px-2.5 py-1 font-mono font-semibold text-[#915C27]">
              {pkg.identifier}
            </span>
            <span
              className={`rounded-md border px-2.5 py-1 font-semibold ${
                pkg.showPrice
                  ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
                  : 'border-[#E8CDA9] bg-[#FAF3E4] text-[#82520F]'
              }`}
            >
              Price: {pkg.showPrice ? 'Show on Website' : 'Hidden on Website'}
            </span>
          </div>

          {isPublished ? (
            liveUrl ? (
              <div className="flex flex-wrap items-center gap-2">
                <CopyUrlButton url={liveUrl} />
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E]"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Open Live Package Page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-1.5 text-[11px] font-medium text-[#82520F]">
                Live link unavailable — configure VITE_PUBLIC_WEBSITE_URL
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-1.5 text-[11px] font-medium text-[#82520F]">
              <EyeOff className="h-3.5 w-3.5" />
              Not live publicly while {pkg.status}
            </span>
          )}
        </div>

        {/* Simulated Public Website Hero */}
        <div className="relative min-h-[260px] overflow-hidden rounded-[1.75rem] bg-[#123a36] text-white flex items-end p-6 sm:p-8">
          {pkg.coverImage?.url && (
            <img
              src={pkg.coverImage.url}
              alt={pkg.coverImage.alt || pkg.title}
              className="absolute inset-0 h-full w-full object-cover opacity-65"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#092b28]/90 via-[#092b28]/25 to-transparent" />

          <div className="relative z-10 grid w-full gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e0d2b4]">
                {pkg.destinationName} · {pkg.collection}
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold font-display">{pkg.title}</h2>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-white/25 px-3 py-1">
                  {pkg.days} days / {pkg.nights} nights
                </span>
                <span className="rounded-full border border-white/25 px-3 py-1 capitalize">
                  {pkg.accommodationCategory} stay
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 text-[#153b36] min-w-[200px]">
              {pkg.showPrice && pkg.startingPrice > 0 && !pkg.isEnquiryOnlyPrice ? (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#71807c]">
                    Indicative from
                  </p>
                  <p className="font-display mt-1 text-3xl font-bold">
                    ₹{pkg.startingPrice.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-[#71807c] capitalize">
                    {pkg.priceBasis.replace('-', ' ')}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#986c3d]">
                    Pricing on request
                  </p>
                  <p className="font-display mt-1 text-xl font-bold text-[#153b36]">
                    Custom Quotation
                  </p>
                  <p className="text-[11px] text-[#71807c]">Tailored to dates & preferences</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Summary & Dynamic Package Sections */}
        <div className="space-y-4">
          {!isRichTextEmpty(pkg.summary) && (
            <RichTextContent
              value={pkg.summary}
              className="text-sm leading-relaxed text-[#5e6d69] rounded-2xl border border-[#E8E2D8] bg-[#FAF8F4] p-4"
            />
          )}

          {getPreviewSections(pkg).map((sec) => {
            if (sec.sectionType === 'highlights') {
              return (
                <div key={sec.id} className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                    {sec.title}
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {sec.points.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3 text-xs font-semibold text-[#153b36]"
                      >
                        ★ {h.text}
                      </div>
                    ))}
                  </div>
                </div>
              )
            }

            if (sec.sectionType === 'accommodation') {
              return (
                <div key={sec.id} className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                    {sec.title}
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {pkg.accommodation.map((stay) => (
                      <div
                        key={stay.id}
                        className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3 text-xs"
                      >
                        <p className="font-bold text-[#153b36]">{stay.name}</p>
                        <p className="text-[#746B60] mt-0.5">
                          {stay.category} · {stay.nights} nights · {stay.room}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )
            }

            if (sec.sectionType === 'notes') {
              return (
                <div
                  key={sec.id}
                  className="rounded-2xl border border-[#E8CDA9] bg-[#FBF6EF] p-4 space-y-1.5 text-xs"
                >
                  <h4 className="font-bold text-[#915C27]">{sec.title}</h4>
                  {sec.points.map((pt) => (
                    <p key={pt.id} className="text-[#514A41]">
                      — {pt.text}
                    </p>
                  ))}
                </div>
              )
            }

            return (
              <div
                key={sec.id}
                className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-[#153b36] uppercase tracking-wider">{sec.title}</h4>
                  {sec.sectionType === 'custom' && (
                    <span className="rounded bg-[#F6F8EF] border border-[#D4DFB1] px-2 py-0.5 text-[10px] font-semibold text-[#505C28]">
                      Custom Section
                    </span>
                  )}
                </div>
                <ul className="space-y-1 text-[#514A41]">
                  {sec.points.map((pt) => (
                    <li key={pt.id}>
                      {sec.sectionType === 'inclusions'
                        ? '✓ '
                        : sec.sectionType === 'exclusions'
                          ? '— '
                          : '• '}
                      {pt.text}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        {/* Itinerary Snapshot */}
        {pkg.itinerary.length > 0 && (
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
              Itinerary Outline ({pkg.itinerary.length} Days)
            </h4>
            <div className="space-y-2">
              {pkg.itinerary.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-4 py-3 text-xs"
                >
                  <span className="font-bold text-[#915C27]">
                    Day {String(d.day).padStart(2, '0')} · {d.location || pkg.destinationName}
                  </span>
                  <p className="font-bold text-[#153b36] mt-0.5">{d.title}</p>
                  {!isRichTextEmpty(d.description) && (
                    <RichTextContent value={d.description} className="text-[#514A41] mt-1" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(pkg)
              }}
              className="rounded-xl border border-[#915C27] bg-[#FBF6EF] px-4 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
            >
              Edit Package
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
          >
            Close Preview
          </button>
        </div>
      </div>
    </Modal>
  )
}
