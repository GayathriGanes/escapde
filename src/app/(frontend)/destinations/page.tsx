import type { Metadata } from 'next'
import { DestinationExplorer } from '@/components/DestinationExplorer'
import { PageHero } from '@/components/PageHero'
import { getDestinations } from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Destinations',
  description:
    'Explore domestic and international destinations with editable sample travel guidance.',
}
export default async function DestinationsPage() {
  return (
    <main>
      <PageHero
        eyebrow="Destinations"
        title="A world of possibilities, thoughtfully narrowed."
        copy="Browse domestic favourites and international icons, then let us shape the route around you."
      />
      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <DestinationExplorer destinations={await getDestinations()} />
        </div>
      </section>
    </main>
  )
}
