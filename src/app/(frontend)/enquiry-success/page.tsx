import Link from 'next/link'
import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Enquiry Received' }
export default function Page() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-20">
      <div className="max-w-2xl rounded-[2rem] bg-white p-9 text-center shadow-[0_30px_80px_rgba(19,53,48,.1)] md:p-14">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#edf5f1] text-2xl text-[#1f6f5c]">
          ✓
        </span>
        <p className="eyebrow mt-7">Enquiry received</p>
        <h1 className="font-display mt-4 text-5xl leading-none text-[#153b36]">
          Your journey is now on our map.
        </h1>
        <p className="mt-6 leading-7 text-[#60706c]">
          Thank you. The Escapde Travels team will review your request and manually prepare the
          appropriate next steps or customised quotation. This is not an automated booking
          confirmation.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-secondary">
            Return home
          </Link>
          <Link href="/destinations" className="btn-primary">
            Keep exploring
          </Link>
        </div>
      </div>
    </main>
  )
}
