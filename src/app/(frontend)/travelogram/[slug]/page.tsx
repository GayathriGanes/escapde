import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowIcon } from '@/components/icons'
import { RichTextContent } from '@/components/RichTextContent'
import {
  getPublicTravelogramPost,
  getPublicTravelogramPosts,
  isEditorialVideoMedia,
  resolvePublicMediaHref,
} from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const story = await getPublicTravelogramPost(slug)
  if (!story) return {}

  const title = story.seoTitle?.trim() || story.title
  const description = story.seoDescription?.trim() || story.excerpt || undefined
  const isImage = Boolean(story.coverMedia?.url && !isEditorialVideoMedia(story.coverMedia))
  const ogImageUrl = isImage ? resolvePublicMediaHref(story.coverMedia?.url) : null

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: story.publishedAt ?? undefined,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                alt: story.coverMedia?.alt || story.title,
              },
            ],
          }
        : {}),
    },
  }
}

function formatStoryDate(iso?: string | null): string {
  if (!iso) return ''
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default async function TravelogramStoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [story, allStories] = await Promise.all([
    getPublicTravelogramPost(slug),
    getPublicTravelogramPosts(),
  ])
  if (!story) notFound()

  const isVideo = isEditorialVideoMedia(story.coverMedia)
  const videoHref = isVideo ? resolvePublicMediaHref(story.coverMedia?.url) : null
  const displayDate = formatStoryDate(story.publishedAt || story.createdAt)
  const moreStories = allStories.filter((item) => item.id !== story.id).slice(0, 3)

  return (
    <main className="bg-[#f8f5ee]">
      {/* Visual Hero Stage */}
      <article>
        <section className="bg-[#0c2e2b] px-5 pb-14 pt-16 text-white md:px-10 md:pb-20 md:pt-24">
          <div className="mx-auto max-w-5xl space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#d8c9a7]">
                <Link href="/travelogram" className="hover:text-white transition-colors">
                  Travelogram
                </Link>
                {displayDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{displayDate}</span>
                  </>
                )}
              </div>

              {story.externalLink && (
                <a
                  href={story.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-light"
                >
                  Open story link
                </a>
              )}
            </div>

            <h1 className="font-display max-w-4xl text-[clamp(2.8rem,6.5vw,5.6rem)] leading-[0.92] tracking-[-0.035em]">
              {story.title}
            </h1>
            {story.subtitle && (
              <p className="max-w-3xl text-lg leading-relaxed text-white/80 md:text-xl">
                {story.subtitle}
              </p>
            )}

            {story.coverMedia?.url && (
              <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-black/40 shadow-2xl">
                {isVideo && videoHref ? (
                  <video
                    src={videoHref}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[640px] w-full bg-black object-contain"
                  />
                ) : (
                  <div className="relative aspect-[16/10] w-full">
                    <Image
                      src={story.coverMedia.url}
                      alt={story.coverMedia.alt || story.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 1024px"
                      className="object-cover"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Rich Media Story Narrative */}
        <section className="px-5 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-[#173d3818] bg-white px-6 py-10 shadow-xs md:px-14 md:py-14">
            <RichTextContent
              value={story.contentHtml}
              className="text-base leading-8 text-[#364743] md:text-[1.0625rem]"
            />

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#173d3818] pt-8">
              <Link href="/travelogram" className="btn-secondary">
                ← All Travelogram stories
              </Link>
              <Link href="/plan-your-trip" className="btn-primary">
                Customise a journey like this
              </Link>
            </div>
          </div>
        </section>
      </article>

      {/* More Visual Stories */}
      {moreStories.length > 0 && (
        <section className="border-t border-[#173d3815] px-5 py-16 md:px-10 md:py-20">
          <div className="mx-auto max-w-[1440px]">
            <p className="eyebrow">Visual stream</p>
            <h2 className="font-display mt-3 text-4xl text-[#153b36]">More from Travelogram</h2>
            <div className="mt-8 grid gap-7 md:grid-cols-3">
              {moreStories.map((item) => {
                const itemIsVideo = isEditorialVideoMedia(item.coverMedia)
                const itemVideoHref = itemIsVideo
                  ? resolvePublicMediaHref(item.coverMedia?.url)
                  : null
                return (
                  <Link
                    key={item.id}
                    href={`/travelogram/${item.slug}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-[#123a36] text-white shadow-sm"
                  >
                    {itemIsVideo && itemVideoHref ? (
                      <video
                        src={itemVideoHref}
                        muted
                        playsInline
                        preload="metadata"
                        className="size-full object-cover opacity-85 transition duration-500 group-hover:scale-105"
                      />
                    ) : item.coverMedia?.url ? (
                      <Image
                        src={item.coverMedia.url}
                        alt={item.coverMedia.alt || item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover opacity-90 transition duration-500 group-hover:scale-105"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#092b28] via-[#092b28]/30 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <h3 className="font-display text-2xl leading-tight text-white">
                        {item.title}
                      </h3>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#e5d8bb]">
                        Open story <ArrowIcon className="size-3.5" />
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
