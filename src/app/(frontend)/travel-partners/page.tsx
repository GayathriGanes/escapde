import type { Metadata } from 'next'
import { EnquiryForm } from '@/components/EnquiryForm'
import { PageHero } from '@/components/PageHero'
export const metadata: Metadata = { title: 'Travel Partners' }
const opportunities = [
  'International and domestic holiday arrangements',
  'Hotel and resort reservations',
  'Airport transfers and ground transportation',
  'Sightseeing tours and local activities',
  'Tailor-made itineraries',
  'Destination-specific travel arrangements',
  'Travel agency and B2B support',
]
export default function Page() {
  return (
    <main>
      <PageHero
        eyebrow="B2B partnerships"
        title="Let’s Connect, Collaborate, and Take Travel Further."
        copy="We welcome conversations with travel agencies, tour operators, destination management companies, accommodation providers and activity operators."
      />
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Collaboration opportunities</p>
            <div className="mt-7 grid gap-3">
              {opportunities.map((item, i) => (
                <div key={item} className="flex gap-4 rounded-xl bg-white p-5">
                  <span className="font-display text-2xl text-[#986c3d]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="text-sm font-semibold">{item}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[1.5rem] bg-white p-7 shadow-sm md:p-10">
            <h2 className="font-display text-4xl">Start a partnership conversation.</h2>
            <p className="mt-3 text-sm leading-6 text-[#60706c]">
              Tell us about your business and the collaboration you have in mind.
            </p>
            <div className="mt-8">
              <EnquiryForm type="partnership" partnership />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
