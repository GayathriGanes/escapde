import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowIcon } from '@/components/icons'
import { RichTextContent } from '@/components/RichTextContent'
import {
  getPublicJournal,
  getPublicJournals,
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
  const post = await getPublicJournal(slug)
  if (!post) return {}

  const title = post.seoTitle?.trim() || post.title
  const description = post.seoDescription?.trim() || post.excerpt || undefined
  const isImage = Boolean(post.coverMedia?.url && !isEditorialVideoMedia(post.coverMedia))
  const ogImageUrl = isImage ? resolvePublicMediaHref(post.coverMedia?.url) : null

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: post.publishedAt ?? undefined,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                alt: post.coverMedia?.alt || post.title,
              },
            ],
          }
        : {}),
    },
  }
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

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [post, allJournals] = await Promise.all([getPublicJournal(slug), getPublicJournals()])
  if (!post) notFound()

  const isVideo = isEditorialVideoMedia(post.coverMedia)
  const coverVideoHref = isVideo ? resolvePublicMediaHref(post.coverMedia?.url) : null
  const displayDate = formatEditorialDate(post.publishedAt || post.createdAt)
  const moreJournals = allJournals.filter((item) => item.id !== post.id).slice(0, 3)

  return (
    <main className="bg-[#f8f5ee]">
      {/* Editorial Article Header */}
      <article>
        <header className="bg-[#123a36] px-5 pb-14 pt-20 text-white md:px-10 md:pb-20 md:pt-28">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#d8c9a7]">
              <Link href="/journals" className="hover:text-white transition-colors">
                Escapde Journals
              </Link>
              {displayDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{displayDate}</span>
                </>
              )}
            </div>

            <h1 className="font-display mt-5 text-[clamp(2.8rem,6vw,5.4rem)] leading-[0.94] tracking-[-0.03em]">
              {post.title}
            </h1>
            {post.subtitle && (
              <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/80 md:text-xl">
                {post.subtitle}
              </p>
            )}

            {post.externalLink && (
              <div className="mt-7">
                <a
                  href={post.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-light"
                >
                  Open featured link
                </a>
              </div>
            )}
          </div>
        </header>

        {/* Featured Cover Media */}
        {post.coverMedia?.url && (
          <div className="mx-auto -mt-6 max-w-5xl px-5 md:-mt-10 md:px-10">
            <div className="relative overflow-hidden rounded-[2rem] border border-[#173d3820] bg-[#0c2e2b] shadow-2xl">
              {isVideo && coverVideoHref ? (
                <video
                  src={coverVideoHref}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[560px] w-full bg-[#0c2e2b] object-cover"
                />
              ) : (
                <div className="relative aspect-[16/9] w-full">
                  <Image
                    src={post.coverMedia.url}
                    alt={post.coverMedia.alt || post.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 1024px"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Editorial Body */}
        <section className="px-5 py-14 md:px-10 md:py-20">
          <div className="mx-auto max-w-3xl rounded-[2rem] border border-[#173d3815] bg-white px-6 py-10 shadow-xs md:px-12 md:py-14">
            <RichTextContent
              value={post.contentHtml}
              className="text-base leading-8 text-[#364743] md:text-[1.0625rem]"
            />

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#173d3818] pt-8">
              <Link href="/journals" className="btn-secondary">
                ← All journals
              </Link>
              <Link href="/plan-your-trip" className="btn-primary">
                Plan a journey like this
              </Link>
            </div>
          </div>
        </section>
      </article>

      {/* Further Reading */}
      {moreJournals.length > 0 && (
        <section className="border-t border-[#173d3815] px-5 py-16 md:px-10 md:py-20">
          <div className="mx-auto max-w-[1440px]">
            <p className="eyebrow">Continue reading</p>
            <h2 className="font-display mt-3 text-4xl text-[#153b36]">More from Escapde Journals</h2>
            <div className="mt-8 grid gap-7 md:grid-cols-3">
              {moreJournals.map((item) => {
                const itemIsVideo = isEditorialVideoMedia(item.coverMedia)
                const itemVideoHref = itemIsVideo
                  ? resolvePublicMediaHref(item.coverMedia?.url)
                  : null
                return (
                  <Link
                    key={item.id}
                    href={`/journals/${item.slug}`}
                    className="group overflow-hidden rounded-[1.5rem] border border-[#173d3818] bg-white shadow-xs transition hover:shadow-lg"
                  >
                    <div className="relative aspect-[16/10] bg-[#e7dfcf]">
                      {itemIsVideo && itemVideoHref ? (
                        <video
                          src={itemVideoHref}
                          muted
                          playsInline
                          preload="metadata"
                          className="size-full object-cover"
                        />
                      ) : item.coverMedia?.url ? (
                        <Image
                          src={item.coverMedia.url}
                          alt={item.coverMedia.alt || item.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : null}
                    </div>
                    <div className="p-6">
                      <h3 className="font-display text-2xl text-[#153b36] transition group-hover:text-[#986c3d]">
                        {item.title}
                      </h3>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#153b36]">
                        Read article <ArrowIcon className="size-3.5" />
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
