import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { DestinationCard, PackageCard, mediaValue } from '@/components/Cards'
import { ArrowIcon } from '@/components/icons'
import {
  getDestinations,
  getHomepageDestinations,
  getPackages,
  getWebsiteContent,
} from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Personalised Holidays & Thoughtfully Mapped Journeys',
  description:
    'Discover curated destinations, detailed itineraries and customised travel planning with Escapde Travels.',
}

const collections = [
  ['Escapde Romance', 'Honeymoons and romantic holidays.', 'romance'],
  ['Escapde Family', 'Family holidays and shared experiences.', 'family'],
  ['Escapde Explore', 'Cultural discovery and sightseeing.', 'explore'],
  ['Escapde Adventure', 'Nature, adventure and outdoor travel.', 'adventure'],
  ['Escapde Luxe', 'Premium stays and personalised experiences.', 'luxe'],
  ['Escapde Escape', 'Short breaks and weekend getaways.', 'escape'],
  ['Escapde Cultural', 'Museums, historic sites and local festivals.', 'cultural'],
]
const experiences = [
  ['Family Get-away', 'Shared discoveries with space for every generation.'],
  ['Romantic Escapes', 'Private moments and meaningful celebrations.'],
  ['Corporate Trip', 'Efficient arrangements built around business priorities.'],
  ['Friends Ride', 'Flexible, energetic journeys best shared together.'],
  ['Slow Travel', 'Fewer stops, deeper experiences and room to breathe.'],
  ['Adventure & Outdoors', 'Landscapes that invite you to step further.'],
]

export default async function HomePage() {
  const [homepageData, allDestinations, packages, websiteContent] = await Promise.all([
    getHomepageDestinations(),
    getDestinations(),
    getPackages(),
    getWebsiteContent(),
  ])
  const hero =
    mediaValue(websiteContent.hero.heroImage) ??
    mediaValue(
      allDestinations.find((item) => item.slug === 'kerala')?.heroImage ??
        homepageData.destinations[0]?.heroImage,
    )
  const heroCopy = websiteContent.hero
  return (
    <main>
      <section className="relative min-h-[82vh] overflow-hidden bg-[#123a36]">
        {hero && (
          <Image
            src={hero.url!}
            alt={hero.alt}
            fill
            priority
            loading="eager"
            sizes="100vw"
            className="object-cover opacity-75"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#092b28]/85 via-[#092b28]/35 to-transparent" />
        <div className="relative mx-auto flex min-h-[82vh] max-w-[1440px] items-end px-5 pb-16 pt-32 md:px-10 md:pb-24">
          <div className="max-w-3xl text-white">
            <p className="mb-5 text-xs font-bold uppercase tracking-[.25em] text-[#e5d8bb]">
              {heroCopy.eyebrow}
            </p>
            <h1 className="font-display text-[clamp(4rem,9vw,8rem)] leading-[.82] tracking-[-.05em]">
              {heroCopy.headline}
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-white/80">
              {heroCopy.subheadline}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={heroCopy.primaryCtaHref} className="btn-light">
                {heroCopy.primaryCtaLabel}
              </Link>
              <Link
                href={heroCopy.secondaryCtaHref}
                className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white hover:bg-white/10"
              >
                {heroCopy.secondaryCtaLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead
            eyebrow="Curated places"
            title="Explore the World, Your Way."
            copy="From breathtaking landscapes to vibrant cities, discover destinations waiting to become part of your story."
          />
          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {homepageData.destinations.map((d) => (
              <DestinationCard key={d.id} destination={d} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/destinations" className="btn-secondary">
              View all destinations
            </Link>
          </div>
        </div>
      </section>

      <section className="section-shell bg-[#123a36] text-white">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead
            light
            eyebrow="Signature collections"
            title="Find Your Kind of Escape."
            copy="Seven distinct travel moods, each adapted to your pace, people and priorities."
          />
          <div className="mt-12 grid gap-px overflow-hidden rounded-[2rem] bg-white/15 md:grid-cols-2 lg:grid-cols-4">
            {collections.map(([title, copy, filter], index) => (
              <Link
                key={title}
                href={`/packages?collection=${filter}`}
                className={`group min-h-56 bg-[#153f3a] p-7 transition hover:bg-[#1d4b45] ${index === 0 ? 'lg:col-span-2' : ''}`}
              >
                <span className="text-xs text-white/40">0{index + 1}</span>
                <h3 className="font-display mt-10 text-3xl">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-white/60">{copy}</p>
                <ArrowIcon className="mt-6 size-5 text-[#d8c9a7] transition group-hover:translate-x-2" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead
            eyebrow="Sample packages"
            title="Journeys Worth Discovering."
            copy="Illustrative itineraries with indicative prices, ready to be shaped around your travel dates and preferences."
          />
          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {[...packages]
              .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
              .slice(0, 6)
              .map((item) => (
                <PackageCard key={item.id} item={item} />
              ))}
          </div>
        </div>
      </section>

      <section className="section-shell bg-[#e7dfcf]">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead eyebrow="Travel experiences" title="However you travel, make it yours." />
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {experiences.map(([title, copy], i) => (
              <div key={title} className="min-h-60 rounded-[1.5rem] bg-[#f8f5ee] p-7">
                <span className="font-display text-5xl text-[#b8a786]">0{i + 1}</span>
                <h3 className="font-display mt-8 text-3xl text-[#153b36]">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#60706c]">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid items-end gap-10 lg:grid-cols-[1fr_1.2fr]">
            <SectionHead
              eyebrow="Travel that fits"
              title="Your priorities set the budget."
              copy="We work around what matters most to you—balancing location, comfort, experiences and value without forcing a one-size-fits-all package."
            />
            <div className="grid gap-4">
              {[
                [
                  'Smart & Affordable',
                  'Budget hotels, standard rooms, guesthouses and value-for-money stays.',
                ],
                [
                  'Comfort & Convenience',
                  '3–4 star hotels, boutique properties and comfortable resorts.',
                ],
                [
                  'Premium Experiences',
                  'Luxury 5-star hotels, premium resorts and private villas.',
                ],
              ].map(([title, copy], i) => (
                <div
                  key={title}
                  className="flex gap-5 rounded-2xl border border-[#173d3820] bg-white p-5"
                >
                  <span className="font-display text-3xl text-[#986c3d]">0{i + 1}</span>
                  <div>
                    <h3 className="font-display text-2xl text-[#153b36]">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[#60706c]">{copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell bg-white">
        <div className="mx-auto max-w-[1440px]">
          <SectionHead eyebrow="Why Escapde?" title="Planning that starts by listening." />
          <div className="mt-12 grid gap-8 md:grid-cols-5">
            {[
              'Personalised Planning',
              'Budget-Conscious Options',
              'Multiple Travel Services',
              'Attention to Detail',
              'A Human Approach',
            ].map((item, i) => (
              <div key={item} className="border-l border-[#b7c2bd] pl-5">
                <span className="eyebrow">0{i + 1}</span>
                <h3 className="font-display mt-5 text-2xl text-[#153b36]">{item}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell">
        <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-2">
          <div className="rounded-[2rem] bg-[#123a36] p-8 text-white md:p-12">
            <p className="eyebrow text-[#d8c9a7]">Travel inspiration</p>
            <h2 className="font-display mt-5 text-5xl leading-none">
              Three ideas for travelling more meaningfully.
            </h2>
            <div className="mt-10 grid gap-5">
              {[
                'Pair one iconic experience with one unplanned afternoon.',
                'Choose fewer bases and spend more time discovering each place.',
                'Let the season shape your route, not just the postcard.',
              ].map((idea, i) => (
                <div key={idea} className="flex gap-4 border-t border-white/15 pt-5">
                  <span className="text-[#d8c9a7]">0{i + 1}</span>
                  <p className="text-sm leading-6 text-white/70">{idea}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[2rem] bg-[#e7dfcf] p-8 md:p-12">
            <p className="eyebrow">Testimonials</p>
            {websiteContent.testimonials.length > 0 ? (
              <>
                <h2 className="font-display mt-5 text-5xl leading-none text-[#153b36]">
                  Stories from our travellers.
                </h2>
                <div className="mt-8 space-y-6">
                  {websiteContent.testimonials.map((t) => {
                    const avatar = mediaValue(t.image)
                    return (
                      <article
                        key={t.id}
                        className="border-t border-[#153b361a] pt-6 first:border-t-0 first:pt-0"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm tracking-wider text-[#986c3d]" aria-label={`${t.rating} out of 5 stars`}>
                            {'★'.repeat(t.rating)}
                          </div>
                          {t.trip && (
                            <span className="text-[11px] font-bold uppercase tracking-widest text-[#60706c]">
                              {t.trip}
                            </span>
                          )}
                        </div>
                        <blockquote className="mt-3 border-l-2 border-[#986c3d] pl-5 text-lg leading-7 text-[#29433e]">
                          “{t.content}”
                        </blockquote>
                        <div className="mt-4 flex items-center gap-3">
                          {avatar?.url && (
                            <Image
                              src={avatar.url}
                              alt={avatar.alt || t.name}
                              width={40}
                              height={40}
                              className="size-10 rounded-full object-cover border border-[#153b3620]"
                            />
                          )}
                          <div>
                            <p className="text-sm font-bold text-[#153b36]">{t.name}</p>
                            {t.location && (
                              <p className="text-xs text-[#60706c]">{t.location}</p>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display mt-5 text-5xl leading-none text-[#153b36]">
                  Your stories will live here.
                </h2>
                <blockquote className="mt-10 border-l-2 border-[#986c3d] pl-6 text-xl leading-8 text-[#435954]">
                  “Placeholder testimonial — genuine customer feedback will be added after approval.”
                </blockquote>
                <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#7b817d]">
                  Clearly labelled placeholder
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {websiteContent.faqs.length > 0 && (
        <section className="section-shell bg-white">
          <div className="mx-auto max-w-[1440px]">
            <SectionHead
              eyebrow="Frequently Asked Questions"
              title="Thoughtful answers before you set out."
            />
            <div className="mt-10 grid gap-4 lg:grid-cols-2">
              {websiteContent.faqs.map((faq, idx) => (
                <details
                  key={faq.id}
                  open={idx < 2}
                  className="group rounded-2xl border border-[#173d3820] bg-[#faf8f3] p-6 transition-colors open:bg-white"
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-display text-2xl leading-snug text-[#153b36]">
                    <span>{faq.question}</span>
                    <span className="mt-1 shrink-0 font-sans text-lg font-bold text-[#986c3d] transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#5d6764]">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="px-5 pb-20 md:px-10">
        <div className="mx-auto max-w-[1440px] rounded-[2rem] bg-[#986c3d] px-7 py-16 text-center text-white md:px-16">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-white/65">
            Your dream destination. Your kind of journey.
          </p>
          <h2 className="font-display mx-auto mt-5 max-w-4xl text-5xl leading-none md:text-7xl">
            Let&apos;s Plan Your Next Adventure.
          </h2>
          <p className="mx-auto mt-6 max-w-xl leading-7 text-white/75">
            Tell us where you want to go. We&apos;ll help you create a journey that fits your
            dreams, preferences, and budget.
          </p>
          <Link href="/plan-your-trip" className="btn-light mt-8">
            Start planning
          </Link>
        </div>
      </section>
    </main>
  )
}

function SectionHead({
  eyebrow,
  title,
  copy,
  light = false,
}: {
  eyebrow: string
  title: string
  copy?: string
  light?: boolean
}) {
  return (
    <div className="max-w-3xl">
      <p className={`eyebrow ${light ? 'text-[#d8c9a7]' : ''}`}>{eyebrow}</p>
      <h2 className={`section-title mt-4 ${light ? '!text-white' : ''}`}>{title}</h2>
      {copy && (
        <p className={`mt-6 max-w-2xl leading-7 ${light ? 'text-white/65' : 'text-[#60706c]'}`}>
          {copy}
        </p>
      )}
    </div>
  )
}
