'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { SiteSetting } from '@/payload-types'
import { CloseIcon, MenuIcon } from './icons'

const links = [
  ['Home', '/'],
  ['Destinations', '/destinations'],
  ['Packages', '/packages'],
  ['Experiences', '/experiences'],
  ['About Us', '/about'],
  ['Travel Partners', '/travel-partners'],
]

export function Header() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#123a36]/95 text-white backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 lg:px-10">
        <Link href="/" className="group flex items-center gap-3 leading-none" aria-label="Escapde Travels home">
          <div className="size-10 overflow-hidden rounded-xl border border-[#d8c9a7]/30 shadow-xs shrink-0">
            <img src="/logo.jpg" alt="Escapde Travels Logo" className="size-full object-cover" />
          </div>
          <div>
            <span className="font-display block text-2xl tracking-tight">Escapde</span>
            <span className="block text-[9px] font-semibold uppercase tracking-[.32em] text-[#d8c9a7]">
              Travels
            </span>
          </div>
        </Link>
        <nav className="hidden items-center gap-7 text-sm lg:flex" aria-label="Primary navigation">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="transition hover:text-[#e4d8bc]">
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-4 lg:flex">
          <Link href="/contact" className="text-sm hover:text-[#e4d8bc]">
            Contact Us
          </Link>
          <Link href="/plan-your-trip" className="btn-light">
            Plan your trip
          </Link>
        </div>
        <button
          className="grid size-11 place-items-center rounded-full border border-white/20 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
        >
          {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" className="border-t border-white/10 px-5 py-6 lg:hidden">
          <div className="grid gap-1">
            {links.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="border-b border-white/10 py-3 text-lg"
              >
                {label}
              </Link>
            ))}
            <Link href="/contact" onClick={() => setOpen(false)} className="py-3 text-lg">
              Contact Us
            </Link>
            <Link
              href="/plan-your-trip"
              onClick={() => setOpen(false)}
              className="btn-light mt-4 text-center"
            >
              Plan your trip
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}

export function Footer({ settings }: { settings: SiteSetting }) {
  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`
  return (
    <footer className="bg-[#0c2e2b] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 md:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div>
          <div className="flex items-center gap-3">
            <div className="size-10 overflow-hidden rounded-xl border border-[#d8c9a7]/30 shadow-xs shrink-0">
              <img src="/logo.jpg" alt="Escapde Travels Logo" className="size-full object-cover" />
            </div>
            <p className="font-display text-3xl">Escapde</p>
          </div>
          <p className="mt-2 text-xs uppercase tracking-[.2em] text-[#d8c9a7]">
            {settings.tagline}
          </p>
          <p className="mt-6 max-w-sm text-sm leading-6 text-white/65">
            Personalised holidays, meaningful experiences and seamless travel arrangements designed
            around you.
          </p>
        </div>
        <FooterLinks
          title="Explore"
          links={[
            ['Destinations', '/destinations'],
            ['Tour packages', '/packages'],
            ['Experiences', '/experiences'],
            ['Plan your trip', '/plan-your-trip'],
          ]}
        />
        <FooterLinks
          title="Company"
          links={[
            ['About us', '/about'],
            ['Travel partners', '/travel-partners'],
            ['Contact', '/contact'],
            ['Visual sitemap', '/sitemap'],
            ['Privacy policy', '/privacy'],
            ['Terms & conditions', '/terms'],
          ]}
        />
        <div>
          <p className="eyebrow text-[#d8c9a7]">Contact</p>
          <div className="mt-5 grid gap-3 text-sm text-white/70">
            <a href={phoneHref}>{settings.phone}</a>
            <a href={`mailto:${settings.email}`}>{settings.email}</a>
            <p>{settings.address}</p>
            <a href="https://instagram.com/escapde.planners" target="_blank" rel="noreferrer">
              {settings.instagram}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-6 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Escapde Travels. Your Dream Destination. Your Kind of Journey.
      </div>
    </footer>
  )
}

function FooterLinks({ title, links: items }: { title: string; links: string[][] }) {
  return (
    <div>
      <p className="eyebrow text-[#d8c9a7]">{title}</p>
      <div className="mt-5 grid gap-3 text-sm text-white/70">
        {items.map(([label, href]) => (
          <Link key={href} href={href} className="hover:text-white">
            {label}
          </Link>
        ))}
      </div>
    </div>
  )
}

export function WhatsAppButton({
  message = 'Hello Escapde Travels, I would like help planning a trip.',
}: {
  message?: string
}) {
  const href = `https://wa.me/919342731932?text=${encodeURIComponent(message)}`
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-40 flex size-14 items-center justify-center rounded-full bg-[#1f6f5c] text-sm font-bold text-white shadow-xl ring-4 ring-white/60"
      aria-label="Chat with Escapde Travels on WhatsApp"
    >
      WA
    </a>
  )
}
