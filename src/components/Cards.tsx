import Image from 'next/image'
import Link from 'next/link'
import type { Destination, Media, Package } from '@/payload-types'
import type { PublicDestination, PublicPackage } from '@/lib/travel-data'
import { stripHtmlToPlainText } from '@/lib/rich-text'
import { ArrowIcon } from './icons'

export function mediaValue(value: string | Media | null | undefined) {
  return typeof value === 'object' && value?.url ? value : null
}

function formatDestinationType(type: string) {
  return type === 'european' ? 'European countries' : type
}

export function DestinationCard({
  destination,
  href,
}: {
  destination: Destination | PublicDestination
  href?: string
}) {
  const image = mediaValue(destination.heroImage)
  return (
    <article className="group overflow-hidden rounded-[1.75rem] bg-white shadow-[0_20px_60px_rgba(19,53,48,.08)]">
      <Link href={href ?? `/destinations/${destination.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#dcd6c9]">
          {image && (
            <Image
              src={image.url!}
              alt={image.alt || destination.name}
              fill
              sizes="(max-width:768px) 100vw, 33vw"
              className="object-cover transition duration-700 group-hover:scale-105"
            />
          )}
          <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#123a36]">
            {formatDestinationType(destination.type)}
          </span>
        </div>
        <div className="p-6">
          <p className="eyebrow">{destination.countryOrRegion}</p>
          <h3 className="font-display mt-2 text-3xl text-[#153b36]">{destination.name}</h3>
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#5d6764]">
            {stripHtmlToPlainText(destination.shortDescription || destination.introduction)}
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#986c3d]">
            Explore destination <ArrowIcon className="size-4" />
          </span>
        </div>
      </Link>
    </article>
  )
}

export function PackageCard({ item }: { item: Package | PublicPackage }) {
  const image = mediaValue(item.coverImage)
  const destination = item.destination && typeof item.destination === 'object' ? item.destination : null
  const showPrice =
    (item as PublicPackage).showPrice !== false &&
    item.startingPrice !== null &&
    item.startingPrice > 0
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#183e3920] bg-white">
      <div className="relative aspect-[16/11] overflow-hidden bg-[#dcd6c9]">
        {image && (
          <Image
            src={image.url!}
            alt={image.alt || item.title}
            fill
            sizes="(max-width:768px) 100vw, 33vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
        )}
        {Boolean(item.featured) && (
          <span className="absolute top-4 right-4 rounded-full border border-[#d8c9a7]/70 bg-[#986c3d]/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fff8eb] shadow-xs backdrop-blur-xs">
            ★ Featured
          </span>
        )}
        <span className="absolute bottom-4 left-4 rounded-full bg-[#123a36] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white">
          {item.days} days · {item.nights} nights
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow">{destination?.name ?? 'Curated journey'}</p>
        <h3 className="font-display mt-2 text-2xl leading-tight text-[#153b36]">{item.title}</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="tag">{item.accommodationCategory}</span>
          <span className="tag">{item.collection}</span>
        </div>
        <ul className="mt-5 grid gap-2 text-sm text-[#5d6764]">
          {item.highlights?.slice(0, 2).map((highlight) => (
            <li key={highlight.id}>— {highlight.text}</li>
          ))}
        </ul>
        <div className="mt-auto flex items-end justify-between border-t border-[#173d3815] pt-5">
          {showPrice && item.startingPrice !== null ? (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#78817f]">Indicative from</p>
              <p className="font-display text-2xl text-[#153b36]">
                ₹{item.startingPrice.toLocaleString('en-IN')}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#78817f]">Pricing</p>
              <p className="font-display text-lg text-[#153b36]">Available on enquiry</p>
            </div>
          )}
          <Link
            href={`/packages/${item.slug}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#986c3d]"
          >
            Details <ArrowIcon className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  )
}
