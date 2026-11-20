import Link from 'next/link'
import type { Metadata } from 'next'
import { PageHero } from '@/components/PageHero'
export const metadata: Metadata = { title: 'About Us' }
const services = [
  'Domestic and international holidays',
  'Corporate travel arrangements',
  'Accommodation and flights',
  'Visa assistance',
  'Transportation and transfers',
  'Activities and travel support',
]
export default function Page() {
  return (
    <main>
      <PageHero
        eyebrow="About Escapde"
        title="Travel planning should feel personal."
        copy="At Escapde Travels, we believe every journey should be as unique as the traveller taking it."
      />
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Our story</p>
            <h2 className="section-title mt-4">
              Understand the vision. Curate the right experiences.
            </h2>
          </div>
          <div className="space-y-5 text-base leading-8 text-[#60706c]">
            <p>
              We specialise in creating thoughtfully planned holidays, meaningful experiences, and
              seamless travel arrangements tailored to individual preferences, interests, and
              budgets.
            </p>
            <p>
              From relaxing escapes and adventurous getaways to family holidays, romantic retreats,
              international explorations and corporate travel requirements, our role is to make
              planning easier from beginning to end.
            </p>
          </div>
        </div>
      </section>
      <section className="section-shell bg-white">
        <div className="mx-auto max-w-[1200px]">
          <p className="eyebrow">Our approach</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              ['Listen', 'We begin with your priorities, pace and practical needs.'],
              ['Curate', 'We shape the right route, stays and experiences around them.'],
              ['Support', 'We help coordinate the journey with clear, human communication.'],
            ].map(([title, copy]) => (
              <div key={title} className="rounded-2xl bg-[#edf1eb] p-7">
                <h3 className="font-display text-3xl">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#60706c]">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-2">
          <div className="rounded-[1.5rem] bg-[#123a36] p-8 text-white">
            <p className="eyebrow text-[#d8c9a7]">Proposed mission</p>
            <p className="font-display mt-5 text-4xl">
              To make thoughtful, personalised travel planning easier and more human.
            </p>
            <p className="mt-5 text-xs text-white/50">
              Editable proposed brand messaging, pending approval.
            </p>
          </div>
          <div className="rounded-[1.5rem] bg-[#e7dfcf] p-8">
            <p className="eyebrow">Proposed vision</p>
            <p className="font-display mt-5 text-4xl text-[#153b36]">
              A future where every traveller can experience a journey that genuinely fits.
            </p>
            <p className="mt-5 text-xs text-[#6b746f]">
              Editable proposed brand messaging, pending approval.
            </p>
          </div>
        </div>
        <div className="mx-auto mt-14 max-w-[1200px]">
          <p className="eyebrow">Our services</p>
          <div className="mt-7 grid gap-3 md:grid-cols-3">
            {services.map((s) => (
              <div
                key={s}
                className="rounded-xl border border-[#173d3820] p-5 text-sm font-semibold"
              >
                {s}
              </div>
            ))}
          </div>
          <Link href="/plan-your-trip" className="btn-primary mt-9">
            Plan your next journey
          </Link>
        </div>
      </section>
    </main>
  )
}
