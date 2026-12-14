import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { PageHero } from '@/components/PageHero'
import { ArrowIcon } from '@/components/icons'
import {
  getPublicTravelogramPosts,
  isEditorialVideoMedia,
  resolvePublicMediaHref,
} from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Travelogram',
  description:
    'Visual travel stories, destination photography and video dispatches curated by Escapde Travels.',
  openGraph: {
    title: 'Travelogram | Escapde Travels',
    description:
      'Visual travel stories, destination photography and video dispatches curated by Escapde Travels.',
    type: 'website',
  },
}

function formatStoryDate(iso?: string | null): string {
  if (!iso) return ''
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default async function TravelogramPage() {
  const stories = await getPublicTravelogramPosts()

  return (
    <main>
      <PageHero
        eyebrow="Travelogram"
        title="Destinations captured in motion & light."
        copy="An immersive visual stream of photography, short travel reels and place-driven dispatches from our curated routes."
      />

      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          {stories.length === 0 ? (
            <div className="rounded-[2rem] border border-[#173d3820] bg-[#123a36] px-7 py-16 text-center text-white md:px-14">
              <p className="eyebrow text-[#d8c9a7]">Visual showcase</p>
              <h2 className="font-display mt-4 text-4xl">New visual stories are on the way.</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/75">
                Our Travelogram collection is being curated with field photography and video clips.
                Browse our destinations or curated journals meanwhile.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/destinations" className="btn-light">
                  Explore destinations
                </Link>
                <Link
                  href="/journals"
                  className="rounded-full border border-white/35 px-6 py-3 text-sm font-bold text-white hover:bg-white/10"
                >
                  Read Escapde Journals
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {stories.map((story, idx) => {
                const isVideo = isEditorialVideoMedia(story.coverMedia)
                const videoHref = isVideo ? resolvePublicMediaHref(story.coverMedia?.url) : null
                const isWideLead = idx === 0 && stories.length > 2

                return (
                  <Link
                    key={story.id}
                    href={`/travelogram/${story.slug}`}
                    className={`group relative overflow-hidden rounded-[2rem] bg-[#123a36] text-white shadow-sm transition hover:-translate-y-1 hover:shadow-2xl ${
                      isWideLead ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-[#0c2e2b] ${
                        isWideLead ? 'aspect-[16/9]' : 'aspect-[4/5]'
                      }`}
                    >
                      {isVideo && videoHref ? (
                        <video
                          src={videoHref}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="size-full object-cover opacity-85 transition duration-700 group-hover:scale-105"
                        />
                      ) : story.coverMedia?.url ? (
                        <Image
                          src={story.coverMedia.url}
                          alt={story.coverMedia.alt || story.title}
                          fill
                          priority={idx === 0}
                          sizes={
                            isWideLead
                              ? '(max-width: 1024px) 100vw, 66vw'
                              : '(max-width: 768px) 100vw, 33vw'
                          }
                          className="object-cover opacity-90 transition duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center bg-[#184843] text-xs font-bold uppercase tracking-[0.2em] text-[#d8c9a7]">
                          Travelogram Story
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#092b28] via-[#092b28]/35 to-transparent" />

                      <div className="absolute top-5 left-5 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f8f5ee] backdrop-blur-md">
                          {isVideo ? 'Video Reel' : 'Visual Story'}
                        </span>
                        {(story.publishedAt || story.createdAt) && (
                          <span className="rounded-full bg-black/30 px-3 py-1 text-[10px] font-semibold text-white/85 backdrop-blur-md">
                            {formatStoryDate(story.publishedAt || story.createdAt)}
                          </span>
                        )}
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-7 md:p-9">
                        <h2
                          className={`font-display leading-[0.98] text-white transition group-hover:text-[#e5d8bb] ${
                            isWideLead ? 'text-4xl md:text-5xl' : 'text-3xl md:text-4xl'
                          }`}
                        >
                          {story.title}
                        </h2>
                        {story.excerpt && (
                          <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-6 text-white/80">
                            {story.excerpt}
                          </p>
                        )}
                        <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#e5d8bb]">
                          Open story <ArrowIcon className="size-3.5 transition group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
