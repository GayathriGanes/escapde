import React from 'react'
import {
  Calendar,
  Clock,
  ExternalLink,
  EyeOff,
  Globe,
  MapPin,
  Package,
  Tag as TagIcon,
} from 'lucide-react'
import type { ApiDestination, ApiPageSection, ApiSectionItem } from '../../lib/api'
import { StatusBadge } from '../ui/Badge'
import { CopyUrlButton } from '../ui/CopyUrlButton'
import { Modal } from '../ui/Modal'
import { RichTextContent } from '../ui/RichTextContent'
import { isRichTextEmpty } from '../../lib/richText'
import { getPublicDestinationUrl } from '../../lib/publicWebsiteUrl'
import { formatDestinationTypeLabel } from './helpers'

interface DestinationPreviewModalProps {
  destination: ApiDestination | null
  onClose: () => void
  onEdit?: (dest: ApiDestination, tab?: 'settings' | 'builder') => void
}

function renderItemMetaBadges(item: ApiSectionItem) {
  const fv = item.fieldVisibility || {}
  const chips: React.ReactNode[] = []

  if (fv.category !== false && item.category?.trim()) {
    chips.push(
      <span
        key="cat"
        className="rounded-full bg-[#EAF0D8] border border-[#D4DFB1] px-2.5 py-0.5 text-[10px] font-semibold text-[#3C451F]"
      >
        {item.category.trim()}
      </span>,
    )
  }
  if (fv.location !== false && item.location?.trim()) {
    chips.push(
      <span
        key="loc"
        className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] border border-[#DDD6CB] px-2.5 py-0.5 text-[10px] font-medium text-[#514A41]"
      >
        <MapPin className="h-2.5 w-2.5 text-[#915C27]" />
        {item.location.trim()}
      </span>,
    )
  }
  if (fv.startDate !== false && item.startDate?.trim()) {
    chips.push(
      <span
        key="start"
        className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EF] border border-[#E8CDA9] px-2.5 py-0.5 text-[10px] font-medium text-[#915C27]"
      >
        <Calendar className="h-2.5 w-2.5" />
        From: {item.startDate.trim()}
      </span>,
    )
  }
  if (fv.endDate !== false && item.endDate?.trim()) {
    chips.push(
      <span
        key="end"
        className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EF] border border-[#E8CDA9] px-2.5 py-0.5 text-[10px] font-medium text-[#915C27]"
      >
        To: {item.endDate.trim()}
      </span>,
    )
  }
  if (fv.timing !== false && item.timing?.trim()) {
    chips.push(
      <span
        key="timing"
        className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] border border-[#DDD6CB] px-2.5 py-0.5 text-[10px] font-medium text-[#514A41]"
      >
        <Clock className="h-2.5 w-2.5 text-[#647332]" />
        {item.timing.trim()}
      </span>,
    )
  }

  return chips
}

function renderSectionItems(section: ApiPageSection) {
  const visibleItems = section.items.filter((it) => it.visible !== false)
  if (visibleItems.length === 0) return null

  const gridClass =
    section.layout === 'list' || section.layout === 'timeline'
      ? 'space-y-3'
      : section.layout === 'editorial'
        ? 'grid gap-4 md:grid-cols-1'
        : section.layout === 'cards'
          ? 'grid gap-4 md:grid-cols-2'
          : 'grid gap-4 md:grid-cols-3'

  return (
    <div className={gridClass}>
      {visibleItems.map((item) => {
        const fv = item.fieldVisibility || {}
        const metaChips = renderItemMetaBadges(item)
        const visibleCustomFields = (item.customFields || []).filter(
          (cf) => cf.visible !== false && cf.label.trim() && cf.value.trim(),
        )
        const showWebsite = fv.websiteUrl !== false && Boolean(item.websiteUrl?.trim())

        return (
          <div
            key={item.id}
            className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden flex flex-col justify-between"
          >
            <div>
              {item.image?.url && (
                <div className="aspect-[16/9] bg-[#F2EEE7] overflow-hidden">
                  <img
                    src={item.image.url}
                    alt={item.image.alt || item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="p-4 space-y-2">
                {item.title?.trim() && (
                  <h4 className="font-display text-lg font-bold text-[#153b36]">
                    {item.title}
                  </h4>
                )}
                {!isRichTextEmpty(item.description) && (
                  <RichTextContent
                    value={item.description}
                    className="text-xs leading-relaxed text-[#514A41]"
                  />
                )}

                {metaChips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">{metaChips}</div>
                )}

                {visibleCustomFields.length > 0 && (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[#E8E2D8] text-[11px]">
                    {visibleCustomFields.map((cf) => (
                      <div key={cf.id}>
                        <dt className="font-bold text-[#514A41]">{cf.label}:</dt>
                        <dd className="text-[#746B60]">{cf.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </div>

            {showWebsite && (
              <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] px-4 py-2">
                <a
                  href={item.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#915C27] hover:underline"
                >
                  <span>Visit Website</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export const DestinationPreviewModal: React.FC<DestinationPreviewModalProps> = ({
  destination,
  onClose,
  onEdit,
}) => {
  if (!destination) return null

  const liveUrl = getPublicDestinationUrl(destination.slug)
  const isPublished = destination.status === 'PUBLISHED'
  const allSections = destination.pageSections || []
  const visibleSections = allSections.filter((s) => s.visible !== false)
  const hiddenSections = allSections.filter((s) => s.visible === false)

  return (
    <Modal
      isOpen={!!destination}
      onClose={onClose}
      title={`Public Page Preview: ${destination.name}`}
      subtitle={`/destinations/${destination.slug}`}
      maxWidth="4xl"
    >
      <div className="space-y-6 text-[#29271F]">
        {/* Top Status & Live URL Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={destination.status} />
            <span className="rounded-md bg-[#FFFDFC] border border-[#DDD6CB] px-2.5 py-1 font-semibold text-[#514A41]">
              {formatDestinationTypeLabel(destination.type)}
            </span>
            {destination.addToHomePage && (
              <span className="rounded-md bg-[#F6F8EF] border border-[#D4DFB1] px-2.5 py-1 font-semibold text-[#505C28]">
                Selected for Home Page {destination.homePageVisible ? '(Visible)' : '(Hidden)'}
              </span>
            )}
            {hiddenSections.length > 0 && (
              <span className="rounded-md bg-[#FAF3E4] border border-[#E8CDA9] px-2.5 py-1 font-semibold text-[#82520F]">
                {hiddenSections.length} Section{hiddenSections.length === 1 ? '' : 's'} Hidden Publicly
              </span>
            )}
          </div>

          {isPublished ? (
            liveUrl ? (
              <div className="flex flex-wrap items-center gap-2">
                <CopyUrlButton url={liveUrl} />
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Open Live Destination Page</span>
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
              Not live on public site while {destination.status}
            </span>
          )}
        </div>

        {/* Simulated Public Website Hero */}
        <div className="relative min-h-[260px] overflow-hidden rounded-[1.75rem] bg-[#123a36] text-white flex items-end">
          {destination.heroImage?.url && (
            <img
              src={destination.heroImage.url}
              alt={destination.heroImage.alt || destination.name}
              className="absolute inset-0 h-full w-full object-cover opacity-75"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#092b28]/90 via-[#092b28]/35 to-transparent" />
          <div className="relative z-10 p-6 sm:p-8 max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#e0d2b4]">
              {destination.countryOrRegion} · {formatDestinationTypeLabel(destination.type)}
            </p>
            <h2 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight font-display">
              {destination.name}
            </h2>
            {!isRichTextEmpty(destination.introduction || destination.shortDescription) && (
              <RichTextContent
                value={destination.introduction || destination.shortDescription}
                className="rich-text-content-inverse mt-3 text-sm leading-relaxed text-white/85"
              />
            )}
            {destination.showTags !== false && destination.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {destination.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/25 bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-[#f3ead6]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Page Builder Sections (Respecting Section & Individual Field Visibility) */}
        {visibleSections.length > 0 && (
          <div className="space-y-6">
            {visibleSections.map((sec) => (
              <section
                key={sec.id}
                className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    {sec.showSubtitle !== false && sec.subtitle?.trim() && (
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                        {sec.subtitle}
                      </p>
                    )}
                    <h3 className="text-xl font-bold text-[#153b36] font-display">
                      {sec.title}
                    </h3>
                    {!isRichTextEmpty(sec.description) && (
                      <RichTextContent
                        value={sec.description}
                        className="text-xs leading-relaxed text-[#514A41] max-w-2xl"
                      />
                    )}
                  </div>
                  {sec.image?.url && (
                    <div className="h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-[#DDD6CB]">
                      <img
                        src={sec.image.url}
                        alt={sec.image.alt || sec.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {renderSectionItems(sec)}
              </section>
            ))}
          </div>
        )}

        {/* Planning Details & Linked Packages */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-[#DDD6CB] bg-[#edf1eb]/60 p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#153b36]">
              Planning Notes Visibility Summary
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#153b36]">Best time to visit:</span>
                <span className="text-[10px] font-semibold text-[#505C28]">
                  {destination.showBestTime !== false ? 'Show on Website' : 'Hidden on Website'}
                </span>
              </div>
              {destination.showBestTime !== false && (
                <p className="text-[#514A41]">
                  {destination.bestTime || 'To be tailored to your interests.'}
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#DDD6CB]">
                <span className="font-bold text-[#153b36]">Recommended duration:</span>
                <span className="text-[10px] font-semibold text-[#505C28]">
                  {destination.showRecommendedDuration !== false
                    ? 'Show on Website'
                    : 'Hidden on Website'}
                </span>
              </div>
              {destination.showRecommendedDuration !== false && (
                <p className="text-[#514A41]">
                  {destination.recommendedDuration || 'Discuss with our planners.'}
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#DDD6CB]">
                <span className="inline-flex items-center gap-1 font-bold text-[#153b36]">
                  <TagIcon className="h-3 w-3" /> Tags:
                </span>
                <span className="text-[10px] font-semibold text-[#505C28]">
                  {destination.showTags !== false ? 'Show on Website' : 'Hidden on Website'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#153b36] mb-2">
              <Package className="h-3.5 w-3.5 text-[#915C27]" />
              Linked Travel Packages ({destination.packageCount})
            </span>
            {destination.packages.length > 0 ? (
              <div className="space-y-2">
                {destination.packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#29271F]">{pkg.title}</p>
                      <p className="text-[11px] text-[#746B60]">
                        {pkg.identifier} · {pkg.days}D / {pkg.nights}N
                      </p>
                    </div>
                    <span className="font-semibold text-[#915C27]">
                      {pkg.startingPrice > 0
                        ? `₹${pkg.startingPrice.toLocaleString('en-IN')}`
                        : 'On Request'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#746B60]">
                No linked packages yet — custom itinerary prompt shown on public page.
              </p>
            )}
          </div>
        </div>

        {/* Gallery */}
        {destination.gallery.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#514A41] mb-3">
              Destination Gallery ({destination.gallery.length})
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {destination.gallery.map((g) => (
                <div
                  key={g.id}
                  className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#DDD6CB] bg-[#F2EEE7]"
                >
                  <img
                    src={g.image.url}
                    alt={g.image.alt || destination.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer buttons */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
          {onEdit && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onEdit(destination, 'builder')
                }}
                className="rounded-xl border border-[#647332] bg-[#F6F8EF] px-4 py-2 text-xs font-semibold text-[#505C28] hover:bg-[#EAF0D8] transition-colors"
              >
                Open Page Builder
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onEdit(destination, 'settings')
                }}
                className="rounded-xl border border-[#915C27] bg-[#FBF6EF] px-4 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] transition-colors"
              >
                Edit Settings
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
          >
            Close Preview
          </button>
        </div>
      </div>
    </Modal>
  )
}
