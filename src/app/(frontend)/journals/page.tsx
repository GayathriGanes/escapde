import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { PageHero } from '@/components/PageHero'
import { ArrowIcon } from '@/components/icons'
import {
  getPublicJournals,
  isEditorialVideoMedia,
  resolvePublicMediaHref,
  type PublicEditorialPost,
} from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Escapde Journals',
  description:
    'Editorial travel essays, field notes, seasonal guides and thoughtful stories from Escapde Travels.',
  openGraph: {
    title: 'Escapde Journals | Escapde Travels',
    description:
      'Editorial travel essays, field notes, seasonal guides and thoughtful stories from Escapde Travels.',
    type: 'website',
  },
}

function formatEditorialDate(iso?: string | null): string {
  if (!iso) return ''
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function JournalCover({ post, priority = false }: { post: PublicEditorialPost; priority?: boolean }) {
  const isVideo = isEditorialVideoMedia(post.coverMedia)
  const resolvedVideoUrl = isVideo ? resolvePublicMediaHref(post.coverMedia?.url) : null

  if (isVideo && resolvedVideoUrl) {
    return (
      <video
        src={resolvedVideoUrl}
        muted
        playsInline
        preload="metadata"
        className="size-full object-cover"
      />
    )
  }

  if (post.coverMedia?.url) {
    return (
      <Image
        src={post.coverMedia.url}
        alt={post.coverMedia.alt || post.title}
        fill
        priority={priority}
        sizes={priority ? '(max-width: 1024px) 100vw, 58vw' : '(max-width: 768px) 100vw, 33vw'}
        className="object-cover transition duration-700 group-hover:scale-105"
      />
    )
  }

  return (
    <div className="flex size-full items-center justify-center bg-[#e7dfcf] text-xs font-bold uppercase tracking-[0.2em] text-[#6d7b77]">
      Escapde Journal
    </div>
  )
}

export default async function JournalsPage() {
  const journals = await getPublicJournals()
  const [lead, ...rest] = journals

  return (
    <main>
      <PageHero
        eyebrow="Escapde Journals"
        title="Stories, perspectives & field notes."
        copy="Long-form editorial writing on destinations, slower travel rhythms, seasonal windows and journeys designed with care."
      />

      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          {journals.length === 0 ? (
            <div className="rounded-[2rem] border border-[#173d3820] bg-white px-7 py-16 text-center md:px-14">
              <p className="eyebrow">Coming soon</p>
              <h2 className="font-display mt-4 text-4xl text-[#153b36]">
                Our travel journals are in preparation.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#60706c]">
                Check back soon for curated destination essays, or explore our handpicked journeys
                and custom trip planner in the meantime.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/destinations" className="btn-primary">
                  Explore destinations
                </Link>
                <Link href="/plan-your-trip" className="btn-secondary">
                  Plan your trip
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-14">
              {/* Featured Lead Editorial Article */}
              {lead && (
                <Link
                  href={`/journals/${lead.slug}`}
                  className="group grid overflow-hidden rounded-[2rem] border border-[#173d3818] bg-white shadow-sm transition hover:shadow-xl lg:grid-cols-[1.2fr_1fr]"
                >
                  <div className="relative aspect-[16/10] bg-[#e7dfcf] lg:aspect-auto lg:min-h-[420px]">
                    <JournalCover post={lead} priority />
                  </div>
                  <div className="flex flex-col justify-between p-8 md:p-12">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="eyebrow">Featured journal</span>
                        {(lead.publishedAt || lead.createdAt) && (
                          <span className="text-xs text-[#6d7b77]">
                            {formatEditorialDate(lead.publishedAt || lead.createdAt)}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display mt-5 text-4xl leading-[1.02] text-[#153b36] transition group-hover:text-[#986c3d] md:text-5xl">
                        {lead.title}
                      </h2>
                      {lead.excerpt && (
                        <p className="mt-5 line-clamp-4 text-base leading-7 text-[#5e6d69]">
                          {lead.excerpt}
                        </p>
                      )}
                    </div>
                    <span className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#153b36]">
                      Read journal <ArrowIcon className="size-4 transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              )}

              {/* Remaining Editorial Articles */}
              {rest.length > 0 && (
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post) => (
                    <Link
                      key={post.id}
                      href={`/journals/${post.slug}`}
                      className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-[#173d3818] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#e7dfcf]">
                        <JournalCover post={post} />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-7">
                        <div>
                          {(post.publishedAt || post.createdAt) && (
                            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8b643b]">
                              {formatEditorialDate(post.publishedAt || post.createdAt)}
                            </p>
                          )}
                          <h3 className="font-display mt-3 text-3xl leading-tight text-[#153b36] transition group-hover:text-[#986c3d]">
                            {post.title}
                          </h3>
                          {post.excerpt && (
                            <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#60706c]">
                              {post.excerpt}
                            </p>
                          )}
                        </div>
                        <span className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#153b36]">
                          Read article{' '}
                          <ArrowIcon className="size-3.5 transition group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
