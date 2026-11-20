import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PackageCard, mediaValue } from '@/components/Cards'
import { getDestination, getDestinations, getPackages } from '@/lib/travel-data'

export async function generateStaticParams() {
  return (await getDestinations()).map((item) => ({ slug: item.slug }))
}
export const dynamicParams = false
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const item = await getDestination((await params).slug)
  return item ? { title: item.name, description: item.shortDescription } : {}
}
export default async function DestinationDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [item, packages] = await Promise.all([getDestination(slug), getPackages()])
  if (!item) notFound()
  const image = mediaValue(item.heroImage)
  const related = packages.filter(
    (pkg) => typeof pkg.destination === 'object' && pkg.destination.id === item.id,
  )
  return (
    <main>
      <section className="relative min-h-[70vh] overflow-hidden bg-[#123a36]">
        {image && (
          <Image
            src={image.url!}
            alt={image.alt}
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
              {item.countryOrRegion} · {item.type}
            </p>
            <h1 className="font-display mt-4 text-[clamp(4rem,10vw,8rem)] leading-[.8]">
              {item.name}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/75">{item.introduction}</p>
          </div>
        </div>
      </section>
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1.4fr_.6fr]">
          <div>
            <p className="eyebrow">Sample destination overview</p>
            <h2 className="section-title mt-4">What might your journey include?</h2>
            <div className="mt-9 grid gap-5 md:grid-cols-2">
              {item.attractions?.length
                ? item.attractions.map((a) => (
                    <div key={a.id} className="rounded-2xl bg-white p-6">
                      <h3 className="font-display text-2xl text-[#153b36]">{a.name}</h3>
                      <p className="mt-2 text-sm leading-6 text-[#60706c]">{a.description}</p>
                    </div>
                  ))
                : item.highlights?.map((h) => (
                    <div key={h.id} className="rounded-2xl bg-white p-6">
                      <h3 className="font-display text-2xl text-[#153b36]">{h.text}</h3>
                      <p className="mt-2 text-sm text-[#60706c]">
                        Illustrative highlight; details will be confirmed during planning.
                      </p>
                    </div>
                  ))}
            </div>
          </div>
          <aside className="rounded-[1.5rem] bg-[#edf1eb] p-7">
            <p className="eyebrow">Planning notes</p>
            <dl className="mt-6 grid gap-6 text-sm">
              <div>
                <dt className="font-bold text-[#153b36]">Best time to visit</dt>
                <dd className="mt-1 leading-6 text-[#60706c]">
                  {item.bestTime || 'To be tailored to your interests.'}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-[#153b36]">Recommended duration</dt>
                <dd className="mt-1 text-[#60706c]">
                  {item.recommendedDuration || 'Discuss with our planners.'}
                </dd>
              </div>
            </dl>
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
          <p className="eyebrow">Available packages</p>
          <h2 className="section-title mt-4">Start with an itinerary. Make it yours.</h2>
          {related.length ? (
            <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {related.map((pkg) => (
                <PackageCard key={pkg.id} item={pkg} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-2xl bg-[#edf1eb] p-8">
              <p>No sample package is currently linked. We can design one around you.</p>
              <Link href="/plan-your-trip" className="btn-primary mt-5">
                Plan a custom trip
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
