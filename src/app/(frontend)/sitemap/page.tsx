import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowIcon } from '@/components/icons'
import { getDestinations, getPackages } from '@/lib/travel-data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Visual Sitemap',
  description:
    'Explore the page hierarchy, content routes and enquiry journeys across the Escapde Travels website.',
}

type FixedNode = {
  href: string
  label: string
  note: string
  type?: 'action' | 'system'
}

const experienceNodes: FixedNode[] = [
  { href: '/destinations', label: 'All destinations', note: 'Browse & filter' },
  { href: '/destinations/domestic', label: 'Domestic', note: 'India collection' },
  { href: '/destinations/international', label: 'International', note: 'Global collection' },
  { href: '/packages', label: 'Tour packages', note: 'Browse & filter' },
  { href: '/experiences', label: 'Travel experiences', note: 'Explore by travel style' },
  { href: '/journals', label: 'Escapde Journals', note: 'Editorial travel stories' },
  { href: '/travelogram', label: 'Travelogram', note: 'Visual photo & video moments' },
]

const enquiryNodes: FixedNode[] = [
  {
    href: '/plan-your-trip',
    label: 'Plan your trip',
    note: '8-step customised planner',
    type: 'action',
  },
  {
    href: '/contact',
    label: 'Contact us',
    note: 'General enquiry',
    type: 'action',
  },
  {
    href: '/travel-partners',
    label: 'Travel partners',
    note: 'Partnership enquiry',
    type: 'action',
  },
  {
    href: '/enquiry-success',
    label: 'Enquiry received',
    note: 'Shown only after a saved submission',
    type: 'system',
  },
]

const companyNodes: FixedNode[] = [
  { href: '/about', label: 'About Escapde', note: 'Story, approach & services' },
  { href: '/privacy', label: 'Privacy policy', note: 'Data & enquiry handling' },
  { href: '/terms', label: 'Terms & conditions', note: 'Service conditions' },
]

export default async function SitemapPage() {
  const [destinations, packages] = await Promise.all([getDestinations(), getPackages()])

  return (
    <main className="overflow-hidden bg-[#f8f5ee]">
      <section className="relative border-b border-[#123a36]/10 px-5 pb-20 pt-20 md:px-10 md:pb-28 md:pt-28">
        <div className="absolute -right-48 -top-64 size-[38rem] rounded-full border border-[#b79d6b]/20" />
        <div className="absolute -right-24 -top-44 size-[27rem] rounded-full border border-[#b79d6b]/20" />
        <div className="relative mx-auto max-w-[1440px]">
          <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div className="max-w-4xl">
              <p className="eyebrow">Website architecture</p>
              <h1 className="font-display mt-5 text-[clamp(4rem,9vw,8.5rem)] leading-[.8] tracking-[-.055em] text-[#123a36]">
                Every journey,
                <span className="block text-[#9a7045]">clearly mapped.</span>
              </h1>
              <p className="mt-8 max-w-2xl text-base leading-8 text-[#60706c] md:text-lg">
                A visual guide to the Escapde Travels experience—from inspiration and detailed
                itineraries to personalised enquiries and partnership conversations.
              </p>
            </div>
            <div className="grid min-w-64 grid-cols-2 gap-px overflow-hidden rounded-2xl bg-[#123a36]/10">
              <Stat value={destinations.length} label="Destinations" />
              <Stat value={packages.length} label="Packages" />
              <Stat value={3} label="Enquiry paths" />
              <Stat value={8} label="Planner steps" />
            </div>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#123a36]/10 pt-6">
            <Legend color="bg-[#123a36]" label="Primary page" />
            <Legend color="bg-[#b88752]" label="Conversion page" />
            <Legend color="bg-[#7c928b]" label="CMS-generated detail" />
            <Legend color="bg-[#c8c0ae]" label="System state" />
          </div>
        </div>
      </section>

      <section className="px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <div className="mx-auto max-w-2xl">
            <Link
              href="/"
              className="group flex items-center justify-between rounded-[1.75rem] bg-[#123a36] p-7 text-white shadow-[0_24px_60px_rgba(18,58,54,.18)] transition hover:-translate-y-1 md:p-9"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#d8c9a7]">
                  Root / 00
                </p>
                <h2 className="font-display mt-3 text-4xl md:text-5xl">Homepage</h2>
                <p className="mt-2 text-sm text-white/60">The central point for every journey</p>
              </div>
              <span className="grid size-12 place-items-center rounded-full border border-white/20 transition group-hover:bg-white group-hover:text-[#123a36]">
                <ArrowIcon className="size-5" />
              </span>
            </Link>
            <div className="mx-auto h-16 w-px bg-[#123a36]/25" aria-hidden="true" />
          </div>

          <div className="relative grid gap-8 lg:grid-cols-3">
            <div
              className="absolute left-[16.666%] right-[16.666%] top-0 hidden h-px bg-[#123a36]/20 lg:block"
              aria-hidden="true"
            />
            <MapBranch
              number="01"
              eyebrow="Discover"
              title="Find the right journey"
              description="Inspiration, searchable collections and detailed CMS-managed content."
              nodes={experienceNodes}
            >
              <DetailGroup
                label={`${destinations.length} destination detail pages`}
                basePath="/destinations"
                items={destinations.map((destination) => ({
                  href: `/destinations/${destination.slug}`,
                  label: destination.name,
                }))}
              />
              <DetailGroup
                label={`${packages.length} package & itinerary pages`}
                basePath="/packages"
                items={packages.map((item) => ({
                  href: `/packages/${item.slug}`,
                  label: item.title,
                }))}
              />
            </MapBranch>

            <MapBranch
              number="02"
              eyebrow="Convert"
              title="Start a conversation"
              description="Three enquiry paths, each stored before a confirmation is shown."
              nodes={enquiryNodes}
              featured
            />

            <MapBranch
              number="03"
              eyebrow="Trust"
              title="Know the company"
              description="Brand context, business information and essential legal pages."
              nodes={companyNodes}
            >
              <div className="mt-5 rounded-2xl border border-dashed border-[#123a36]/20 px-5 py-4">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#8b643b]">
                  Utility routes
                </p>
                <p className="mt-2 text-xs leading-5 text-[#60706c]">
                  Custom 404, privacy-policy alias and terms-and-conditions alias support navigation
                  and legacy links.
                </p>
              </div>
            </MapBranch>
          </div>
        </div>
      </section>

      <section className="bg-[#e7dfcf] px-5 py-20 md:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="eyebrow">Content ownership</p>
            <h2 className="font-display mt-4 text-5xl leading-[.95] text-[#123a36] md:text-6xl">
              What stays editable?
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['Destinations', 'Names, imagery, highlights, travel guidance and detail routes.'],
              ['Packages', 'Pricing, durations, inclusions and complete day-wise itineraries.'],
              ['Site settings', 'Company details, contact information and brand settings.'],
              ['Enquiries', 'General, package, planner and partnership submissions.'],
            ].map(([title, copy], index) => (
              <div key={title} className="rounded-[1.4rem] bg-[#f8f5ee] p-6">
                <span className="font-display text-3xl text-[#b88752]">0{index + 1}</span>
                <h3 className="font-display mt-5 text-2xl text-[#123a36]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#60706c]">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

function MapBranch({
  number,
  eyebrow,
  title,
  description,
  nodes,
  featured = false,
  children,
}: {
  number: string
  eyebrow: string
  title: string
  description: string
  nodes: FixedNode[]
  featured?: boolean
  children?: React.ReactNode
}) {
  return (
    <article
      className={`relative rounded-[2rem] border p-6 md:p-8 ${
        featured ? 'border-[#b88752]/40 bg-[#f1e8d8]' : 'border-[#123a36]/10 bg-white/70'
      }`}
    >
      <div
        className="absolute -top-8 left-1/2 hidden h-8 w-px -translate-x-1/2 bg-[#123a36]/20 lg:block"
        aria-hidden="true"
      />
      <div className="flex items-center justify-between">
        <p className="eyebrow">{eyebrow}</p>
        <span className="font-display text-3xl text-[#b7aa91]">{number}</span>
      </div>
      <h2 className="font-display mt-6 text-4xl leading-none text-[#123a36]">{title}</h2>
      <p className="mt-4 min-h-18 text-sm leading-6 text-[#60706c]">{description}</p>
      <div className="mt-7 grid gap-3">
        {nodes.map((node) => (
          <RouteNode key={node.href} node={node} />
        ))}
      </div>
      {children}
    </article>
  )
}

function RouteNode({ node }: { node: FixedNode }) {
  const dot =
    node.type === 'action'
      ? 'bg-[#b88752]'
      : node.type === 'system'
        ? 'bg-[#c8c0ae]'
        : 'bg-[#123a36]'

  return (
    <Link
      href={node.href}
      className="group flex items-center gap-4 rounded-xl border border-[#123a36]/10 bg-[#f8f5ee] p-4 transition hover:border-[#123a36]/30 hover:bg-white"
    >
      <span className={`size-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#203a35]">{node.label}</span>
        <span className="mt-1 block text-[11px] text-[#71807c]">{node.note}</span>
      </span>
      <ArrowIcon className="size-4 shrink-0 text-[#9b8a6c] transition group-hover:translate-x-1" />
    </Link>
  )
}

function DetailGroup({
  label,
  basePath,
  items,
}: {
  label: string
  basePath: string
  items: { href: string; label: string }[]
}) {
  return (
    <div className="mt-5 border-l border-[#7c928b]/50 pl-4">
      <Link
        href={basePath}
        className="text-[10px] font-bold uppercase tracking-[.16em] text-[#667c75] hover:text-[#123a36]"
      >
        {label}
      </Link>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-full bg-[#e8eee9] px-3 py-1.5 text-[10px] font-semibold text-[#405a53] transition hover:bg-[#123a36] hover:text-white"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="bg-white/70 p-5">
      <p className="font-display text-4xl leading-none text-[#123a36]">{value}</p>
      <p className="mt-2 text-[9px] font-bold uppercase tracking-[.14em] text-[#71807c]">{label}</p>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs font-semibold text-[#60706c]">
      <span className={`size-2 rounded-full ${color}`} aria-hidden="true" />
      {label}
    </div>
  )
}
