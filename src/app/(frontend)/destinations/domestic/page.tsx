import type { Metadata } from 'next'
import { DestinationExplorer } from '@/components/DestinationExplorer'
import { PageHero } from '@/components/PageHero'
import { getDestinations } from '@/lib/travel-data'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Domestic Destinations' }
export default async function Page() {
  return (
    <main>
      <PageHero
        eyebrow="Within India"
        title="Remarkable journeys, closer to home."
        copy="From mountain air to tropical waterways, explore illustrative domestic destination ideas."
      />
      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <DestinationExplorer destinations={await getDestinations()} initialType="domestic" />
        </div>
      </section>
    </main>
  )
}
