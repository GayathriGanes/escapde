import type { Metadata } from 'next'
import { PageHero } from '@/components/PageHero'
import { TripPlanner } from '@/components/TripPlanner'
export const metadata: Metadata = {
  title: 'Plan Your Trip',
  description:
    'Tell Escapde Travels your destination, dates, budget, stay style and preferences through a guided trip planning form.',
}
export default function Page() {
  return (
    <main>
      <PageHero
        eyebrow="Customised planning"
        title="Your trip, built around you."
        copy="This is a guided enquiry—not an instant booking. Share what matters, and our team will manually prepare a considered quotation."
      />
      <section className="section-shell">
        <div className="mx-auto max-w-4xl">
          <TripPlanner />
        </div>
      </section>
    </main>
  )
}
