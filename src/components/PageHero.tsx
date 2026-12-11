import Image from 'next/image'
import type { ReactNode } from 'react'
import type { Media } from '@/payload-types'

export function PageHero({
  eyebrow,
  title,
  copy,
  backgroundImage,
  children,
}: {
  eyebrow: string
  title: string
  copy: string
  backgroundImage?: Media | null
  children?: ReactNode
}) {
  return (
    <section className="relative overflow-hidden bg-[#123a36] px-5 py-20 text-white md:px-10 md:py-28">
      {backgroundImage?.url && (
        <>
          <Image
            src={backgroundImage.url}
            alt={backgroundImage.alt || title}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#092b28]/85 via-[#092b28]/55 to-[#092b28]/35" />
        </>
      )}
      <div className="relative z-10 mx-auto max-w-[1440px]">
        <p className="eyebrow text-[#d8c9a7]">{eyebrow}</p>
        <h1 className="font-display mt-5 max-w-5xl text-[clamp(3.7rem,8vw,7.5rem)] leading-[.85] tracking-[-.045em]">
          {title}
        </h1>
        <p className="mt-7 max-w-2xl text-base leading-7 text-white/65">{copy}</p>
        {children}
      </div>
    </section>
  )
}
