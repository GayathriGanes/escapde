import type { ReactNode } from 'react'

export function PageHero({
  eyebrow,
  title,
  copy,
  children,
}: {
  eyebrow: string
  title: string
  copy: string
  children?: ReactNode
}) {
  return (
    <section className="bg-[#123a36] px-5 py-20 text-white md:px-10 md:py-28">
      <div className="mx-auto max-w-[1440px]">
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
