import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { mediaValue, PackageCard } from '@/components/Cards'
import { EnquiryForm } from '@/components/EnquiryForm'
import { Itinerary } from '@/components/Itinerary'
import { RichTextContent } from '@/components/RichTextContent'
import { stripHtmlToPlainText } from '@/lib/rich-text'
import { getPackage, getPackages, type PublicPackage, type PublicPackageSection } from '@/lib/travel-data'

function resolveVisiblePackageSections(item: PublicPackage): PublicPackageSection[] {
  const fallback: PublicPackageSection[] = [
    {
      id: 'predef-highlights',
      sectionType: 'highlights',
      kind: 'predefined',
      title: 'Trip Highlights',
      visible: true,
      order: 1,
      points: item.highlights ?? [],
    },
    {
      id: 'predef-inclusions',
      sectionType: 'inclusions',
      kind: 'predefined',
      title: 'Inclusions',
      visible: true,
      order: 2,
      points: item.inclusions ?? [],
    },
    {
      id: 'predef-exclusions',
      sectionType: 'exclusions',
      kind: 'predefined',
      title: 'Exclusions',
      visible: true,
      order: 3,
      points: item.exclusions ?? [],
    },
    {
      id: 'predef-notes',
      sectionType: 'notes',
      kind: 'predefined',
      title: 'Important Notes',
      visible: true,
      order: 4,
      points: item.importantNotes ?? [],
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

  const source = item.packageSections?.length ? item.packageSections : fallback

  return [...source]
    .sort((a, b) => a.order - b.order)
    .filter((sec) => {
      if (sec.visible === false) return false
      if (sec.sectionType === 'accommodation') {
        return (item.accommodation?.length ?? 0) > 0
      }
      if (sec.sectionType === 'notes') {
        return true
      }
      if (sec.sectionType === 'custom') {
        return (
          sec.title.trim().length > 0 &&
          sec.points.some((p) => p.text.trim().length > 0)
        )
      }
      return sec.points.some((p) => p.text.trim().length > 0)
    })
}

export const dynamic = 'force-dynamic'
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const item = await getPackage((await params).slug)
  const metaDesc = stripHtmlToPlainText(item?.summary)
  return item ? { title: item.title, description: metaDesc || undefined } : {}
}
export default async function PackageDetail({ params }: { params: Promise<{ slug: string }> }) {
  const item = await getPackage((await params).slug)
  if (!item) notFound()
  const image = mediaValue(item.coverImage)
  const destination = typeof item.destination === 'object' ? item.destination : null
  const all = await getPackages()
  const visibleSections = resolveVisiblePackageSections(item)
  const groupedBlocks: Array<
    | { kind: 'full'; section: PublicPackageSection }
    | { kind: 'cards'; sections: PublicPackageSection[] }
  > = []

  for (const sec of visibleSections) {
    if (sec.sectionType === 'highlights' || sec.sectionType === 'notes') {
      groupedBlocks.push({ kind: 'full', section: sec })
    } else {
      const last = groupedBlocks[groupedBlocks.length - 1]
      if (last && last.kind === 'cards') {
        last.sections.push(sec)
      } else {
        groupedBlocks.push({ kind: 'cards', sections: [sec] })
      }
    }
  }
  const related = all
    .filter(
      (p) =>
        p.id !== item.id &&
        (p.collection === item.collection ||
          (p.destination &&
            typeof p.destination === 'object' &&
            destination &&
            p.destination.id === destination.id)),
    )
    .slice(0, 3)
  return (
    <main className="pb-20 md:pb-0">
      <section className="relative min-h-[72vh] overflow-hidden bg-[#123a36]">
        {image && (
          <Image
            src={image.url!}
            alt={image.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-65"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#092b28] via-[#092b28]/20 to-transparent" />
        <div className="relative mx-auto flex min-h-[72vh] max-w-[1440px] items-end px-5 pb-14 md:px-10 md:pb-20">
          <div className="grid w-full gap-8 text-white lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-[#e0d2b4]">
                {destination?.name} · Sample package
              </p>
              <h1 className="font-display mt-4 max-w-5xl text-[clamp(3.5rem,8vw,7rem)] leading-[.84]">
                {item.title}
              </h1>
              <div className="mt-7 flex flex-wrap gap-3 text-sm">
                <span className="rounded-full border border-white/25 px-4 py-2">
                  {item.days} days / {item.nights} nights
                </span>
                <span className="rounded-full border border-white/25 px-4 py-2">
                  {item.accommodationCategory} stay
                </span>
              </div>
            </div>
            <div className="rounded-2xl bg-white p-6 text-[#153b36]">
              {item.showPrice !== false &&
              item.startingPrice !== null &&
              item.startingPrice > 0 ? (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#71807c]">
                    Indicative from
                  </p>
                  <p className="font-display mt-1 text-4xl">
                    ₹{item.startingPrice.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-[#71807c]">{item.priceBasis.replace('-', ' ')}</p>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#71807c]">
                    Bespoke Pricing
                  </p>
                  <p className="font-display mt-1 text-2xl">Available on enquiry</p>
                  <p className="mt-1 text-xs text-[#71807c]">
                    Custom quoted to your dates &amp; preferences
                  </p>
                </>
              )}
              <a href="#enquire" className="btn-primary mt-5 w-full">
                Enquire now
              </a>
            </div>
          </div>
        </div>
      </section>
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_360px]">
          <div>
            <p className="eyebrow">Package overview</p>
            <h2 className="section-title mt-4">Designed as a beginning, not a boundary.</h2>
            <RichTextContent
              value={item.summary}
              className="mt-7 max-w-3xl text-lg leading-8 text-[#5e6d69]"
            />
          </div>
          <aside className="h-fit rounded-[1.5rem] bg-[#edf1eb] p-7">
            <p className="eyebrow">At a glance</p>
            <dl className="mt-6 grid gap-5 text-sm">
              <div>
                <dt className="font-bold">Package code</dt>
                <dd className="text-[#66736f]">{item.identifier}</dd>
              </div>
              <div>
                <dt className="font-bold">Stay style</dt>
                <dd className="capitalize text-[#66736f]">{item.accommodationCategory}</dd>
              </div>
              <div>
                <dt className="font-bold">Collection</dt>
                <dd className="capitalize text-[#66736f]">Escapde {item.collection}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>
      <Itinerary item={item} />
      {groupedBlocks.length > 0 && (
        <section className="section-shell space-y-10">
          {groupedBlocks.map((block, blockIdx) => {
            if (block.kind === 'full') {
              const sec = block.section
              if (sec.sectionType === 'highlights') {
                const pts = sec.points.filter((p) => p.text.trim())
                if (pts.length === 0) return null
                return (
                  <div key={sec.id} className="mx-auto max-w-[1200px]">
                    <h3 className="font-display text-3xl text-[#153b36] mb-5">{sec.title}</h3>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {pts.map((h, ptIdx) => (
                        <div
                          key={h.id || `hl-${ptIdx}`}
                          className="rounded-2xl border border-[#173d3820] bg-white p-5"
                        >
                          <p className="font-display text-xl text-[#153b36]">{h.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              }

              const notePts = sec.points.filter((p) => p.text.trim())
              const noteHeading =
                sec.title === 'Important Notes' ? 'Important pricing information' : sec.title
              return (
                <div
                  key={sec.id}
                  className="mx-auto max-w-[1200px] rounded-2xl border border-[#986c3d40] bg-[#fffaf0] p-6"
                >
                  <h3 className="font-display text-2xl">{noteHeading}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#65716e]">
                    The final quotation depends on travel dates, availability, exchange rates and
                    customer preferences. This is an enquiry-based service, not an instant booking
                    confirmation.
                  </p>
                  {notePts.map((n, ptIdx) => (
                    <p key={n.id || `note-${ptIdx}`} className="mt-2 text-sm text-[#65716e]">
                      — {n.text}
                    </p>
                  ))}
                </div>
              )
            }

            const colsClass =
              block.sections.length === 1
                ? 'lg:grid-cols-1'
                : block.sections.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'

            return (
              <div
                key={`card-group-${blockIdx}`}
                className={`mx-auto grid max-w-[1200px] gap-8 ${colsClass}`}
              >
                {block.sections.map((sec) => {
                  if (sec.sectionType === 'accommodation') {
                    return (
                      <Info key={sec.id} title={sec.title === 'Accommodation & Stays' ? 'Accommodation' : sec.title}>
                        {item.accommodation?.map((stay) => (
                          <div
                            key={stay.id}
                            className="border-b border-[#173d3815] py-4 last:border-0"
                          >
                            <p className="font-semibold">{stay.name}</p>
                            <p className="mt-1 text-sm text-[#64716d]">
                              {stay.category} · {stay.nights} nights
                              <br />
                              {stay.room}
                            </p>
                          </div>
                        ))}
                      </Info>
                    )
                  }

                  const pts = sec.points.filter((p) => p.text.trim())
                  const prefix =
                    sec.sectionType === 'inclusions'
                      ? '✓ '
                      : sec.sectionType === 'exclusions'
                        ? '— '
                        : '• '

                  return (
                    <Info key={sec.id} title={sec.title}>
                      {pts.map((pt, ptIdx) => (
                        <p key={pt.id || `${sec.id}-${ptIdx}`}>
                          {prefix}
                          {pt.text}
                        </p>
                      ))}
                    </Info>
                  )
                })}
              </div>
            )
          })}
        </section>
      )}
      <section
        aria-label="Package next steps"
        className="px-5 pb-16 pt-2 md:px-10 md:pb-24 md:pt-4"
      >
        <div className="mx-auto max-w-[1200px] rounded-[2rem] border border-[#173d3820] bg-[#edf1eb] px-7 py-12 text-center md:px-14 md:py-16">
          <p className="eyebrow">Ready to plan</p>
          <h2 className="font-display mt-4 text-4xl leading-none text-[#153b36] md:text-5xl">
            Take the next step on {item.title}.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#5e6d69] md:text-base">
            Request a tailored quotation for this package or customise the route, dates, stays and
            experiences around your travel preferences.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a href="#enquire" className="btn-primary w-full px-7 py-3.5 sm:w-auto">
              Get Quote
            </a>
            <Link href="/plan-your-trip" className="btn-secondary w-full px-7 py-3.5 sm:w-auto">
              Customise My Journey
            </Link>
          </div>
        </div>
      </section>
      <section id="enquire" className="section-shell bg-[#123a36]">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div className="text-white">
            <p className="eyebrow text-[#d8c9a7]">Package enquiry</p>
            <h2 className="font-display mt-5 text-6xl leading-none">Make this journey your own.</h2>
            <p className="mt-6 leading-7 text-white/65">
              Share your dates and travellers. We’ll review your request and manually prepare a
              tailored quotation.
            </p>
            <a
              className="btn-light mt-8"
              target="_blank"
              rel="noreferrer"
              href={`https://wa.me/919342731932?text=${encodeURIComponent(`Hello Escapde Travels, I am interested in ${item.title} (${item.identifier}).`)}`}
            >
              Enquire on WhatsApp
            </a>
          </div>
          <div className="rounded-[1.5rem] bg-white p-6 md:p-9">
            <EnquiryForm
              type="package"
              packageInfo={{
                title: item.title,
                identifier: item.identifier,
                destination: destination?.name ?? '',
              }}
            />
          </div>
        </div>
      </section>
      {!!related.length && (
        <section className="section-shell">
          <div className="mx-auto max-w-[1440px]">
            <p className="eyebrow">Related journeys</p>
            <h2 className="section-title mt-4">You may also like.</h2>
            <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <PackageCard key={p.id} item={p} />
              ))}
            </div>
          </div>
        </section>
      )}
      <a
        href="#enquire"
        className="fixed inset-x-4 bottom-4 z-30 rounded-full bg-[#123a36] px-6 py-4 text-center text-sm font-bold text-white shadow-2xl md:hidden"
      >
        Enquire about this package
      </a>
    </main>
  )
}
function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[1.5rem] bg-white p-7">
      <h3 className="font-display text-3xl text-[#153b36]">{title}</h3>
      <div className="mt-5 grid gap-3 text-sm leading-6 text-[#5e6d69]">{children}</div>
    </div>
  )
}
