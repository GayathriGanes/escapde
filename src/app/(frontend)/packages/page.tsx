import type { Metadata } from 'next'
import { PackageExplorer } from '@/components/PackageExplorer'
import { PageHero } from '@/components/PageHero'
import { getPackages } from '@/lib/travel-data'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Tour Packages',
  description:
    'Filter illustrative travel packages by destination, budget, duration, experience and stay style.',
}
export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<{
    collection?: string
    experience?: string
    destination?: string
    country?: string
  }>
}) {
  const resolvedSearchParams = await searchParams
  const initialCollection = resolvedSearchParams.collection ?? resolvedSearchParams.experience ?? ''
  const initialCountry = resolvedSearchParams.destination ?? resolvedSearchParams.country ?? ''
  return (
    <main>
      <PageHero
        eyebrow="Tour packages"
        title="A thoughtful starting point for your next story."
        copy="Every sample package is editable. Prices are indicative, and final plans depend on dates, availability and preferences."
      />
      <section className="section-shell">
        <div className="mx-auto max-w-[1440px]">
          <PackageExplorer
            packages={await getPackages()}
            initialCollection={initialCollection}
            initialCountry={initialCountry}
          />
        </div>
      </section>
    </main>
  )
}
