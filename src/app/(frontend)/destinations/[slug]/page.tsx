import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PackageCard, mediaValue } from '@/components/Cards'
import { DestinationSections } from '@/components/DestinationSections'
import { RichTextContent } from '@/components/RichTextContent'
import { isRichTextEmpty, stripHtmlToPlainText } from '@/lib/rich-text'
import { getExperienceLabel, normalizeExperienceKey } from '@/lib/experiences'
import { getDestination, getPackages } from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const item = await getDestination((await params).slug)
  const metaDesc = stripHtmlToPlainText(item?.shortDescription || item?.introduction)
  return item ? { title: item.name, description: metaDesc || undefined } : {}
}
export default async function DestinationDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams?: Promise<{ experience?: string; collection?: string }>
}) {
  const { slug } = await params
  const resolvedSearchParams = (await searchParams) ?? {}
  const activeExperience = normalizeExperienceKey(
    resolvedSearchParams.experience ?? resolvedSearchParams.collection,
  )
  const activeExperienceLabel = getExperienceLabel(activeExperience)
  const [item, packages] = await Promise.all([getDestination(slug), getPackages()])
  if (!item) notFound()
  const image = mediaValue(item.heroImage)
  const destinationPackages = packages.filter(
    (pkg) => typeof pkg.destination === 'object' && pkg.destination !== null && pkg.destination.id === item.id,
  )
  const related = activeExperience
    ? destinationPackages.filter((pkg) => normalizeExperienceKey(pkg.collection) === activeExperience)
    : destinationPackages
  const typeLabel = item.type === 'european' ? 'European countries' : item.type
  const descriptionText = item.introduction || item.shortDescription
  const showBestTime = item.showBestTime !== false && Boolean(item.bestTime?.trim())
  const showRecommendedDuration =
    item.showRecommendedDuration !== false && Boolean(item.recommendedDuration?.trim())
  const showTags = item.showTags !== false && Array.isArray(item.tags) && item.tags.length > 0
  const pageSections = Array.isArray(item.pageSections) ? item.pageSections : []
  const hasPageSections = pageSections.length > 0
  const hasVisiblePlanningNotes = showBestTime || showRecommendedDuration || showTags
  return (
    <main>
      <section className="relative min-h-[70vh] overflow-hidden bg-[#123a36]">
        {image && (
          <Image
            src={image.url!}
            alt={image.alt || item.name}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-70"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#092b28] via-transparent to-transparent" />
        <div className="relative mx-auto flex min-h-[70vh] max-w-[1440px] items-end px-5 pb-16 md:px-10">
          <div className="max-w-4xl text-white">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-[#e0d2b4]">
              {item.countryOrRegion} · {typeLabel}
            </p>
            <h1 className="font-display mt-4 text-[clamp(4rem,10vw,8rem)] leading-[.8]">
              {item.name}
            </h1>
            {!isRichTextEmpty(descriptionText) && (
              <RichTextContent
                value={descriptionText}
                inverse
                className="mt-6 max-w-2xl text-lg leading-8 text-white/80"
              />
            )}
            {showTags && (
              <div className="mt-6 flex flex-wrap gap-2">
                {item.tags!.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#f3ead6] backdrop-blur-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1.4fr_.6fr]">
          <div>
            {hasPageSections ? (
              <DestinationSections sections={pageSections} />
            ) : (
              <>
                <p className="eyebrow">Destination overview</p>
                <h2 className="section-title mt-4">What might your journey include?</h2>
                <div className="mt-9 grid gap-5 md:grid-cols-2">
                  {item.attractions?.length ? (
                    item.attractions.map((a) => (
                      <div key={a.id} className="rounded-2xl bg-white p-6">
                        <h3 className="font-display text-2xl text-[#153b36]">{a.name}</h3>
                        <RichTextContent
                          value={a.description}
                          className="mt-2 text-sm leading-6 text-[#60706c]"
                        />
                      </div>
                    ))
                  ) : item.highlights?.length ? (
                    item.highlights.map((h) => (
                      <div key={h.id} className="rounded-2xl bg-white p-6">
                        <h3 className="font-display text-2xl text-[#153b36]">{h.text}</h3>
                        <p className="mt-2 text-sm text-[#60706c]">
                          Illustrative highlight; details will be confirmed during planning.
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl bg-white p-6 md:col-span-2">
                      <h3 className="font-display text-2xl text-[#153b36]">
                        Tailored experiences in {item.name}
                      </h3>
                      {!isRichTextEmpty(descriptionText) ? (
                        <RichTextContent
                          value={descriptionText}
                          className="mt-2 text-sm leading-6 text-[#60706c]"
                        />
                      ) : (
                        <p className="mt-2 text-sm leading-6 text-[#60706c]">
                          Speak with our travel planners to shape a custom itinerary across{' '}
                          {item.name} around your pace and preferences.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          <aside className="h-fit rounded-[1.5rem] bg-[#edf1eb] p-7">
            <p className="eyebrow">Planning notes</p>
            {hasVisiblePlanningNotes ? (
              <dl className="mt-6 grid gap-6 text-sm">
                {showBestTime && (
                  <div>
                    <dt className="font-bold text-[#153b36]">Best time to visit</dt>
                    <dd className="mt-1 leading-6 text-[#60706c]">{item.bestTime}</dd>
                  </div>
                )}
                {showRecommendedDuration && (
                  <div>
                    <dt className="font-bold text-[#153b36]">Recommended duration</dt>
                    <dd className="mt-1 text-[#60706c]">{item.recommendedDuration}</dd>
                  </div>
                )}
                {showTags && (
                  <div>
                    <dt className="font-bold text-[#153b36]">Travel styles & tags</dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {item.tags!.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#153b36]"
                        >
                          {tag}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-4 text-sm leading-6 text-[#60706c]">
                Personalised planning guidance for {item.name} is tailored around your travel dates.
              </p>
            )}
            <Link href="/plan-your-trip" className="btn-primary mt-8 w-full">
              Customise this trip
            </Link>
          </aside>
        </div>
      </section>
      {!!item.gallery?.length && (
        <section className="px-5 pb-24 md:px-10">
          <div className="mx-auto grid max-w-[1200px] gap-4 md:grid-cols-2">
            {item.gallery.map((entry) => {
              const galleryImage = mediaValue(entry.image)
              return galleryImage ? (
                <div
                  key={entry.id}
                  className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]"
                >
                  <Image
                    src={galleryImage.url!}
                    alt={galleryImage.alt}
                    fill
                    sizes="50vw"
                    className="object-cover"
                  />
                </div>
              ) : null
            })}
          </div>
        </section>
      )}
      <section className="section-shell bg-white">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Available packages</p>
              <h2 className="section-title mt-4">Start with an itinerary. Make it yours.</h2>
            </div>
            {activeExperience && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-[#123a36] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white uppercase">
                  {activeExperienceLabel} experience
                </span>
                <Link
                  href={`/destinations?experience=${encodeURIComponent(activeExperience)}`}
                  className="text-sm font-semibold text-[#123a36] underline underline-offset-4 hover:text-[#1b524c]"
                >
                  All {activeExperienceLabel} destinations
                </Link>
                <Link
                  href={`/destinations/${item.slug}`}
                  className="text-sm font-semibold text-[#53635f] underline underline-offset-4 hover:text-[#123a36]"
                >
                  Show all {item.name} packages
                </Link>
              </div>
            )}
          </div>
          {related.length ? (
            <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {related.map((pkg) => (
                <PackageCard key={pkg.id} item={pkg} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-2xl bg-[#edf1eb] p-8">
              <p className="text-[#123a36]">
                {activeExperience
                  ? `No ${activeExperienceLabel.toLowerCase()} packages are currently published for ${item.name}. We can design a bespoke ${activeExperienceLabel.toLowerCase()} journey around your dates.`
                  : 'No sample package is currently linked. We can design one around you.'}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/plan-your-trip" className="btn-primary">
                  Plan a custom trip
                </Link>
                {activeExperience && destinationPackages.length > 0 && (
                  <Link href={`/destinations/${item.slug}`} className="btn-secondary">
                    Show all {item.name} packages
                  </Link>
                )}
                {activeExperience && (
                  <Link
                    href={`/destinations?experience=${encodeURIComponent(activeExperience)}`}
                    className="btn-secondary"
                  >
                    Back to {activeExperienceLabel} destinations
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
