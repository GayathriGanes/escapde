import Link from 'next/link'
import type { Metadata } from 'next'
import { PageHero } from '@/components/PageHero'
export const metadata: Metadata = { title: 'Travel Experiences' }
const items = [
  [
    'Family Get-away',
    'Shared experiences balanced for different ages, energy levels and interests.',
  ],
  ['Romantic Escapes', 'Private stays, thoughtful details and celebrations designed for two.'],
  ['Corporate Trip', 'Flights, stays, transfers and schedules coordinated around business needs.'],
  ['Friends Ride', 'Flexible, high-energy escapes with room for everyone’s must-do list.'],
  ['Slow Travel', 'Fewer bases, longer stays and more meaningful local connection.'],
  ['Adventure & Outdoors', 'Nature, movement and memorable landscapes with practical planning.'],
]
export default function Page() {
  return (
    <main>
      <PageHero
        eyebrow="Travel experiences"
        title="Begin with how you want to feel."
        copy="Destinations matter. So does the kind of experience you want to bring home."
      />
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-5 md:grid-cols-2">
          {items.map(([title, copy], i) => (
            <article key={title} className="rounded-[1.5rem] bg-white p-8 md:p-10">
              <p className="font-display text-5xl text-[#c1af8b]">0{i + 1}</p>
              <h2 className="font-display mt-7 text-4xl text-[#153b36]">{title}</h2>
              <p className="mt-4 leading-7 text-[#60706c]">{copy}</p>
              <Link
                href={`/packages?collection=${title.toLowerCase()}`}
                className="btn-secondary mt-7"
              >
                Explore ideas
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
