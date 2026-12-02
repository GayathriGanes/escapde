import type { Metadata } from 'next'
import { DestinationExplorer } from '@/components/DestinationExplorer'
import { PageHero } from '@/components/PageHero'
import { getDestinations } from '@/lib/travel-data'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'International Destinations' }
export default async function Page() {
  return (
    <main>
      <PageHero
        eyebrow="Beyond borders"
        title="See the world in your own way."
        copy="Explore illustrative international destination ideas and begin a journey designed around your pace."
      />
      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <DestinationExplorer destinations={await getDestinations()} initialType="international" />
        </div>
      </section>
    </main>
  )
}
