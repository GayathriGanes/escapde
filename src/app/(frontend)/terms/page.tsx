import type { Metadata } from 'next'
import { Legal } from '@/components/Legal'
import { PageHero } from '@/components/PageHero'
export const metadata: Metadata = { title: 'Terms and Conditions' }
export default function Page() {
  return (
    <main>
      <PageHero
        eyebrow="Legal"
        title="Terms & Conditions"
        copy="Important context for sample content, enquiries, quotations and travel arrangements."
      />
      <Legal>
        <h2>Illustrative website content</h2>
        <p>
          Destinations, packages, itineraries and prices shown on this website are demonstration
          content unless confirmed in a formal quotation.
        </p>
        <h2>Enquiry-based service</h2>
        <p>
          Submitting a form or WhatsApp message does not create a booking. Escapde Travels reviews
          requests manually and prepares a quotation based on dates, availability and preferences.
        </p>
        <h2>Pricing and availability</h2>
        <p>
          Indicative prices may change due to availability, exchange rates, supplier terms, travel
          dates and selected services. The final quotation will explain the applicable basis and
          inclusions.
        </p>
        <h2>Travel documentation</h2>
        <p>
          Travellers are responsible for providing accurate details and holding the required travel
          documents. Visa assistance does not guarantee approval.
        </p>
        <h2>Final conditions</h2>
        <p>
          Cancellation terms, supplier conditions and payment requirements will be provided with the
          applicable quotation or booking documents.
        </p>
        <p className="text-xs">
          This editable document is a starting point and should be reviewed and approved by the
          business before publication.
        </p>
      </Legal>
    </main>
  )
}
