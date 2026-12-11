import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { mediaValue } from '@/components/Cards'
import { PageHero } from '@/components/PageHero'
import { getWebsiteContent } from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'About Us' }

export default async function Page() {
  const { about } = await getWebsiteContent()

  const heroImage = mediaValue(about.hero.heroImage)
  const storyImage = mediaValue(about.story.image)
  const storyParagraphs = about.story.paragraphs
    .filter((p) => p.visible !== false && p.text.trim().length > 0)
    .sort((a, b) => a.order - b.order)
  const approachItems = about.approach.items
    .filter((item) => item.visible !== false && item.title.trim().length > 0)
    .sort((a, b) => a.order - b.order)
  const serviceItems = about.services.items
    .filter((item) => item.visible !== false && item.text.trim().length > 0)
    .sort((a, b) => a.order - b.order)

  const showMissionOrVision = about.mission.visible || about.vision.visible
  const showServicesSection = about.services.visible && (serviceItems.length > 0 || about.services.ctaVisible)

  return (
    <main>
      <PageHero
        eyebrow={about.hero.eyebrow}
        title={about.hero.title}
        copy={about.hero.copy}
        backgroundImage={heroImage}
      />

      {about.story.visible && (
        <section className="section-shell">
          <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow">{about.story.eyebrow}</p>
              <h2 className="section-title mt-4">{about.story.heading}</h2>
              {storyImage?.url && (
                <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-2xl bg-[#dcd6c9]">
                  <Image
                    src={storyImage.url}
                    alt={storyImage.alt || about.story.heading}
                    fill
                    sizes="(max-width: 1024px) 100vw, 560px"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
            <div className="space-y-5 text-base leading-8 text-[#60706c]">
              {storyParagraphs.map((p) => (
                <p key={p.id}>{p.text}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {about.approach.visible && approachItems.length > 0 && (
        <section className="section-shell bg-white">
          <div className="mx-auto max-w-[1200px]">
            <p className="eyebrow">{about.approach.eyebrow}</p>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {approachItems.map((item) => (
                <div key={item.id} className="rounded-2xl bg-[#edf1eb] p-7">
                  <h3 className="font-display text-3xl">{item.title}</h3>
                  {item.description && (
                    <p className="mt-3 text-sm leading-6 text-[#60706c]">{item.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {(showMissionOrVision || showServicesSection) && (
        <section className="section-shell">
          {showMissionOrVision && (
            <div
              className={`mx-auto grid max-w-[1200px] gap-8 ${
                about.mission.visible && about.vision.visible ? 'lg:grid-cols-2' : ''
              }`}
            >
              {about.mission.visible && (
                <div className="rounded-[1.5rem] bg-[#123a36] p-8 text-white">
                  <p className="eyebrow text-[#d8c9a7]">{about.mission.eyebrow}</p>
                  <p className="font-display mt-5 text-4xl">{about.mission.statement}</p>
                  {about.mission.footnote && (
                    <p className="mt-5 text-xs text-white/50">{about.mission.footnote}</p>
                  )}
                </div>
              )}
              {about.vision.visible && (
                <div className="rounded-[1.5rem] bg-[#e7dfcf] p-8">
                  <p className="eyebrow">{about.vision.eyebrow}</p>
                  <p className="font-display mt-5 text-4xl text-[#153b36]">
                    {about.vision.statement}
                  </p>
                  {about.vision.footnote && (
                    <p className="mt-5 text-xs text-[#6b746f]">{about.vision.footnote}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {showServicesSection && (
            <div className={`mx-auto max-w-[1200px] ${showMissionOrVision ? 'mt-14' : ''}`}>
              <p className="eyebrow">{about.services.eyebrow}</p>
              {serviceItems.length > 0 && (
                <div className="mt-7 grid gap-3 md:grid-cols-3">
                  {serviceItems.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#173d3820] p-5 text-sm font-semibold"
                    >
                      {s.text}
                    </div>
                  ))}
                </div>
              )}
              {about.services.ctaVisible && about.services.ctaLabel && (
                <Link href={about.services.ctaHref || '/plan-your-trip'} className="btn-primary mt-9">
                  {about.services.ctaLabel}
                </Link>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  )
}
