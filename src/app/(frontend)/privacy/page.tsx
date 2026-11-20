import type { Metadata } from 'next'
import { Legal } from '@/components/Legal'
import { PageHero } from '@/components/PageHero'
export const metadata: Metadata = { title: 'Privacy Policy' }
export default function Page() {
  return (
    <main>
      <PageHero
        eyebrow="Legal"
        title="Privacy Policy"
        copy="A clear overview of how enquiry information is handled on this website."
      />
      <Legal>
        <h2>Information you provide</h2>
        <p>
          When you submit an enquiry, we collect the information you enter, such as your name,
          contact details, travel preferences, dates, budget and message.
        </p>
        <h2>How information is used</h2>
        <p>
          Enquiry information is used to review your request, contact you, prepare travel
          recommendations or quotations, and coordinate the services you request.
        </p>
        <h2>Enquiry records</h2>
        <p>
          Submitted enquiries are stored securely for agency review. They are not displayed
          publicly. Access is limited to authorised website administrators.
        </p>
        <h2>Third-party services</h2>
        <p>
          Links to WhatsApp, Instagram and embedded maps are provided for convenience and are
          governed by those providers’ own privacy practices.
        </p>
        <h2>Your choices</h2>
        <p>
          You may contact Escapde Travels at bookingbyescapde@gmail.com regarding the personal
          information supplied through this website.
        </p>
        <p className="text-xs">
          This editable policy is provided as a practical starting point and should be reviewed by
          the business before publication.
        </p>
      </Legal>
    </main>
  )
}
