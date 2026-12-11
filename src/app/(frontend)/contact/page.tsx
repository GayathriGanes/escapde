import type { Metadata } from 'next'
import { EnquiryForm } from '@/components/EnquiryForm'
import { PageHero } from '@/components/PageHero'
import { SocialLinksBar, getActiveSocialLinks } from '@/components/SocialLinks'
import { getSiteSettings } from '@/lib/travel-data'
export const metadata: Metadata = { title: 'Contact Us' }
export default async function Page() {
  const settings = await getSiteSettings()
  const activeSocialLinks = getActiveSocialLinks(settings)
  return (
    <main>
      <PageHero
        eyebrow="Contact"
        title="Let’s talk about where you want to go."
        copy="Share a question, a rough idea or a complete wish list. We’ll help you understand the next step."
      />
      <section className="section-shell">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Reach us directly</p>
            <div className="mt-7 grid gap-5 text-sm">
              <Contact
                label="Phone & WhatsApp"
                value={settings.phone}
                href="https://wa.me/919342731932"
              />
              <Contact label="Email" value={settings.email} href={`mailto:${settings.email}`} />
              <Contact label="Office" value={settings.address} />
              <Contact
                label="Business hours"
                value={settings.businessHours || 'Contact us to confirm current business hours.'}
              />
              {activeSocialLinks.length > 0 && (
                <div className="border-b border-[#173d3820] pb-5">
                  <p className="eyebrow">Social media</p>
                  <SocialLinksBar links={activeSocialLinks} variant="contact" />
                </div>
              )}
            </div>
          </div>
          <div className="rounded-[1.5rem] bg-white p-7 shadow-sm md:p-10">
            <h2 className="font-display text-4xl">General enquiry</h2>
            <div className="mt-8">
              <EnquiryForm />
            </div>
          </div>
        </div>
        <div className="mx-auto mt-14 max-w-[1200px] overflow-hidden rounded-[1.5rem] bg-[#ddd7c9]">
          <iframe
            title="Map showing Escapde Travels office area"
            src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`}
            className="h-[420px] w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </main>
  )
}
function Contact({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="border-b border-[#173d3820] pb-5">
      <p className="eyebrow">{label}</p>
      {href ? (
        <a href={href} className="mt-2 block text-base font-semibold text-[#153b36]">
          {value}
        </a>
      ) : (
        <p className="mt-2 leading-6 text-[#53635f]">{value}</p>
      )}
    </div>
  )
}
