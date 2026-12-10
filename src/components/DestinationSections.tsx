import Image from 'next/image'
import type { PublicPageSection, PublicSectionItem } from '@/lib/travel-data'
import { RichTextContent } from '@/components/RichTextContent'
import { isRichTextEmpty } from '@/lib/rich-text'
import { ArrowIcon } from './icons'

function getSafeExternalHref(rawUrl: string): string | null {
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

function ItemMeta({ item }: { item: PublicSectionItem }) {
  const fv = item.fieldVisibility ?? {}
  const pills: Array<{ key: string; label?: string; text: string }> = []

  if (fv.category !== false && item.category?.trim()) {
    pills.push({ key: 'category', text: item.category.trim() })
  }
  if (fv.location !== false && item.location?.trim()) {
    pills.push({ key: 'location', label: 'Location', text: item.location.trim() })
  }
  if (fv.startDate !== false && item.startDate?.trim()) {
    pills.push({ key: 'startDate', label: 'Starts', text: item.startDate.trim() })
  }
  if (fv.endDate !== false && item.endDate?.trim()) {
    pills.push({ key: 'endDate', label: 'Ends', text: item.endDate.trim() })
  }
  if (fv.timing !== false && item.timing?.trim()) {
    pills.push({ key: 'timing', label: 'Timing', text: item.timing.trim() })
  }

  const visibleCustomFields = (item.customFields ?? []).filter(
    (cf) => cf.visible !== false && cf.label.trim() && cf.value.trim(),
  )

  if (pills.length === 0 && visibleCustomFields.length === 0) {
    return null
  }

  return (
    <div className="mt-4 space-y-3">
      {pills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {pills.map((pill) => (
            <span
              key={pill.key}
              className="rounded-full bg-[#edf1eb] px-3 py-1 text-xs font-medium text-[#153b36]"
            >
              {pill.label ? `${pill.label}: ${pill.text}` : pill.text}
            </span>
          ))}
        </div>
      )}

      {visibleCustomFields.length > 0 && (
        <dl className="grid gap-2 border-t border-[#173d3815] pt-3 text-xs sm:grid-cols-2">
          {visibleCustomFields.map((cf) => (
            <div key={cf.id}>
              <dt className="font-bold text-[#153b36]">{cf.label}</dt>
              <dd className="text-[#60706c]">{cf.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function ItemWebsiteLink({ item }: { item: PublicSectionItem }) {
  const fv = item.fieldVisibility ?? {}
  if (fv.websiteUrl === false || !item.websiteUrl?.trim()) return null
  const href = getSafeExternalHref(item.websiteUrl)
  if (!href) return null

  return (
    <div className="mt-4 pt-3 border-t border-[#173d3815]">
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#986c3d] hover:underline"
      >
        <span>Visit website</span>
        <ArrowIcon className="size-3.5" />
      </a>
    </div>
  )
}

function SectionItemsList({ section }: { section: PublicPageSection }) {
  const visibleItems = section.items.filter((it) => it.visible !== false)
  if (visibleItems.length === 0) return null

  if (section.layout === 'timeline') {
    return (
      <div className="mt-8 space-y-5 border-l-2 border-[#d8c9a7] pl-6">
        {visibleItems.map((item, idx) => (
          <article
            key={item.id}
            className="relative rounded-2xl bg-white p-6 shadow-[0_12px_32px_rgba(19,53,48,.05)]"
          >
            <span className="absolute -left-[33px] top-6 grid size-4 place-items-center rounded-full bg-[#986c3d] text-[9px] font-bold text-white">
              {idx + 1}
            </span>
            <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
              <div>
                {item.title?.trim() && (
                  <h3 className="font-display text-2xl text-[#153b36]">{item.title}</h3>
                )}
                {!isRichTextEmpty(item.description) && (
                  <RichTextContent
                    value={item.description}
                    className="mt-2 text-sm leading-6 text-[#60706c]"
                  />
                )}
                <ItemMeta item={item} />
                <ItemWebsiteLink item={item} />
              </div>
              {item.image?.url && (
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#dcd6c9] md:w-48">
                  <Image
                    src={item.image.url}
                    alt={item.image.alt || item.title}
                    fill
                    sizes="220px"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    )
  }

  if (section.layout === 'list') {
    return (
      <div className="mt-8 divide-y divide-[#173d3815] rounded-2xl bg-white">
        {visibleItems.map((item) => (
          <article key={item.id} className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {item.image?.url && (
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-[#dcd6c9] sm:w-36">
                  <Image
                    src={item.image.url}
                    alt={item.image.alt || item.title}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="flex-1">
                {item.title?.trim() && (
                  <h3 className="font-display text-2xl text-[#153b36]">{item.title}</h3>
                )}
                {!isRichTextEmpty(item.description) && (
                  <RichTextContent
                    value={item.description}
                    className="mt-1.5 text-sm leading-6 text-[#60706c]"
                  />
                )}
                <ItemMeta item={item} />
                <ItemWebsiteLink item={item} />
              </div>
            </div>
          </article>
        ))}
      </div>
    )
  }

  const containerClass =
    section.layout === 'editorial'
      ? 'mt-8 grid gap-6'
      : section.layout === 'cards'
        ? 'mt-8 grid gap-6 md:grid-cols-2'
        : 'mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3'

  return (
    <div className={containerClass}>
      {visibleItems.map((item) => (
        <article
          key={item.id}
          className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_rgba(19,53,48,.05)]"
        >
          <div>
            {item.image?.url && (
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#dcd6c9]">
                <Image
                  src={item.image.url}
                  alt={item.image.alt || item.title}
                  fill
                  sizes="(max-width:768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-6">
              {item.title?.trim() && (
                <h3 className="font-display text-2xl text-[#153b36]">{item.title}</h3>
              )}
              {!isRichTextEmpty(item.description) && (
                <RichTextContent
                  value={item.description}
                  className="mt-2 text-sm leading-6 text-[#60706c]"
                />
              )}
              <ItemMeta item={item} />
            </div>
          </div>
          <div className="px-6 pb-5">
            <ItemWebsiteLink item={item} />
          </div>
        </article>
      ))}
    </div>
  )
}

export function DestinationSections({ sections }: { sections: PublicPageSection[] }) {
  const visibleSections = [...sections]
    .sort((a, b) => a.order - b.order)
    .filter((section) => section.visible !== false)

  if (visibleSections.length === 0) return null

  return (
    <div className="space-y-14">
      {visibleSections.map((section) => (
        <section key={section.id}>
          <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr] lg:items-end">
            <div>
              {section.showSubtitle !== false && section.subtitle?.trim() && (
                <p className="eyebrow">{section.subtitle}</p>
              )}
              {section.title?.trim() && (
                <h2 className="section-title mt-3">{section.title}</h2>
              )}
              {!isRichTextEmpty(section.description) && (
                <RichTextContent
                  value={section.description}
                  className="mt-4 max-w-2xl text-sm leading-7 text-[#60706c]"
                />
              )}
            </div>
            {section.image?.url && (
              <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-[#dcd6c9]">
                <Image
                  src={section.image.url}
                  alt={section.image.alt || section.title}
                  fill
                  sizes="(max-width:1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            )}
          </div>

          <SectionItemsList section={section} />
        </section>
      ))}
    </div>
  )
}
