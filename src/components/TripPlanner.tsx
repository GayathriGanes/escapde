'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { submitEnquiry, type EnquiryState } from '@/app/(frontend)/actions'

const initialState: EnquiryState = { success: false, message: '' }
type PlannerData = Record<string, string>
type TouchedMap = Record<string, boolean>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[+\d][\d\s()-]{7,24}$/

const ACCOMMODATION_OPTIONS: ReadonlyArray<readonly [string, string]> = [
  ['smart', 'Smart & Affordable'],
  ['comfort', 'Comfort & Convenience'],
  ['premium', 'Premium Experiences'],
  ['no-preference', 'No preference'],
]

const EXPERIENCE_OPTIONS = [
  'Sightseeing',
  'Adventure',
  'Nature',
  'Shopping',
  'Cultural experiences',
  'Beaches',
  'Relaxation',
  'Honeymoon experiences',
  'Family activities',
  'Other',
] as const

function validateWholeNumberRange(
  raw: string | undefined,
  min: number,
  max: number,
  label: string,
): string | undefined {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) return undefined
  const num = Number(trimmed)
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < min || num > max) {
    return `${label} must be a whole number between ${min} and ${max}.`
  }
  return undefined
}

function validatePlannerData(data: PlannerData): Record<string, string> {
  const errors: Record<string, string> = {}

  const hasDestination = Boolean(data.destination?.trim() || data.flexibleDestination === 'true')
  if (!hasDestination) {
    errors.destination = 'Please enter a destination or select “I’m flexible — inspire me”.'
  }

  const departureDate = data.departureDate?.trim() ?? ''
  const returnDate = data.returnDate?.trim() ?? ''
  if (departureDate && returnDate && returnDate < departureDate) {
    errors.returnDate = 'Return date cannot be earlier than your departure date.'
  }

  const daysErr = validateWholeNumberRange(data.days, 1, 365, 'Number of travel days')
  if (daysErr) errors.days = daysErr

  const adultsErr = validateWholeNumberRange(data.adults, 0, 100, 'Adults')
  if (adultsErr) errors.adults = adultsErr

  const childrenErr = validateWholeNumberRange(data.children, 0, 100, 'Children')
  if (childrenErr) errors.children = childrenErr

  const roomsErr = validateWholeNumberRange(data.rooms, 0, 50, 'Rooms')
  if (roomsErr) errors.rooms = roomsErr

  const budgetTrimmed = data.budget?.trim() ?? ''
  if (budgetTrimmed) {
    const budgetNum = Number(budgetTrimmed)
    if (!Number.isFinite(budgetNum) || budgetNum < 0 || budgetNum > 1000000000) {
      errors.budget = 'Estimated budget must be a valid non-negative number.'
    }
  }

  const nameTrimmed = data.name?.trim() ?? ''
  if (nameTrimmed.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).'
  }

  const emailTrimmed = data.email?.trim() ?? ''
  if (!emailPattern.test(emailTrimmed)) {
    errors.email = 'Enter a valid email address.'
  }

  const phoneTrimmed = data.phone?.trim() ?? ''
  if (!phonePattern.test(phoneTrimmed)) {
    errors.phone = 'Enter a valid phone number.'
  }

  const whatsappTrimmed = data.whatsapp?.trim() ?? ''
  if (whatsappTrimmed && !phonePattern.test(whatsappTrimmed)) {
    errors.whatsapp = 'Enter a valid WhatsApp number.'
  }

  return errors
}

export function TripPlanner() {
  const [data, setData] = useState<PlannerData>({
    travelType: 'domestic',
    currency: 'INR',
    budgetBasis: 'total-trip',
    accommodation: 'no-preference',
  })
  const [touched, setTouched] = useState<TouchedMap>({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [submissionToken, setSubmissionToken] = useState('')
  const [state, action, pending] = useActionState(submitEnquiry, initialState)
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const sent = useRef(false)

  useEffect(() => {
    setSubmissionToken(
      globalThis.crypto?.randomUUID?.() ??
        `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    )
  }, [])

  useEffect(() => {
    if (state.success && !sent.current) {
      sent.current = true
      router.push('/enquiry-success')
    }
  }, [state.success, router])

  const update = (name: string, value: string) =>
    setData((current) => ({ ...current, [name]: value }))

  const markTouched = (name: string) =>
    setTouched((current) => (current[name] ? current : { ...current, [name]: true }))

  const resolvedDestination =
    data.destination?.trim() ||
    (data.flexibleDestination === 'true' ? 'Flexible — Inspire me' : '')

  const resolvedPreferredDate =
    data.departureDate && data.returnDate
      ? `${data.departureDate} to ${data.returnDate}`
      : data.departureDate || (data.flexibleDates === 'true' ? 'Flexible dates' : '')

  const clientErrors = validatePlannerData(data)

  const getFieldError = (field: string): string | undefined => {
    if (state.errors?.[field]) return state.errors[field]
    if (submitAttempted || touched[field]) return clientErrors[field]
    return undefined
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    setSubmitAttempted(true)
    const validationErrors = validatePlannerData(data)
    if (Object.keys(validationErrors).length > 0) {
      event.preventDefault()
      const firstErrorKey = Object.keys(validationErrors)[0]
      const targetEl = formRef.current?.querySelector<HTMLElement>(
        `[data-field="${firstErrorKey}"]`,
      )
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      targetEl?.focus({ preventScroll: true })
    }
  }

  const showClientSummaryAlert =
    submitAttempted && Object.keys(clientErrors).length > 0 && (state.success || !state.message)

  return (
    <div className="overflow-hidden rounded-[2rem] border border-[#173d3820] bg-white shadow-[0_30px_80px_rgba(19,53,48,.1)]">
      <div className="bg-[#123a36] px-6 py-7 text-white md:px-10 md:py-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#d8c9a7]">
          Bespoke Trip Brief
        </p>
        <h2 className="font-display mt-2 text-3xl leading-tight md:text-4xl">
          Tell us about your journey.
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
          Share your preferences below in one simple form. Destination and contact details are
          required—everything else helps us tailor your quotation faster.
        </p>
      </div>

      <form ref={formRef} action={action} onSubmit={handleSubmit} noValidate className="p-6 md:p-10">
        <input type="hidden" name="type" value="custom-trip" />
        <input type="hidden" name="submissionToken" value={submissionToken} />
        <input type="hidden" name="tripDetails" value={JSON.stringify(data)} />
        <input type="hidden" name="destination" value={resolvedDestination} />
        <input type="hidden" name="preferredDate" value={resolvedPreferredDate} />
        <input type="hidden" name="adults" value={data.adults ?? ''} />
        <input type="hidden" name="children" value={data.children ?? ''} />
        <input type="hidden" name="name" value={data.name?.trim() ?? ''} />
        <input type="hidden" name="email" value={data.email?.trim() ?? ''} />
        <input type="hidden" name="phone" value={data.phone?.trim() ?? ''} />
        <input type="hidden" name="whatsapp" value={data.whatsapp?.trim() ?? ''} />
        <input type="hidden" name="message" value={data.requirements?.trim() ?? ''} />

        <div className="divide-y divide-[#173d3815] space-y-8">
          {/* Section 1: Destination */}
          <section className="space-y-5">
            <SectionHeader
              number="01"
              title="Destination"
              description="Choose where you would like to travel, or let our specialists recommend options."
            />
            <div className="grid gap-5">
              <PlannerField
                label="Where would you like to go? *"
                name="destination"
                data={data}
                update={update}
                onBlur={() => markTouched('destination')}
                placeholder="Bali, Kerala, Europe…"
                error={getFieldError('destination')}
              />
              <div className="grid gap-3 md:grid-cols-2">
                <Choice
                  name="travelType"
                  value="domestic"
                  label="Domestic"
                  data={data}
                  update={update}
                />
                <Choice
                  name="travelType"
                  value="international"
                  label="International"
                  data={data}
                  update={update}
                />
              </div>
              <Check
                name="flexibleDestination"
                label="I’m flexible — inspire me"
                data={data}
                update={(fieldName, val) => {
                  update(fieldName, val)
                  markTouched('destination')
                }}
              />
            </div>
          </section>

          {/* Section 2: Travel Dates */}
          <section className="space-y-5 pt-8">
            <SectionHeader
              number="02"
              title="Travel Dates"
              description="Share your preferred departure window or let us know if your dates are open."
            />
            <div className="grid gap-5 md:grid-cols-2">
              <PlannerField
                label="Departure date"
                name="departureDate"
                type="date"
                data={data}
                update={update}
                onBlur={() => markTouched('departureDate')}
                error={getFieldError('departureDate')}
              />
              <PlannerField
                label="Return date"
                name="returnDate"
                type="date"
                data={data}
                update={(fieldName, val) => {
                  update(fieldName, val)
                  markTouched('returnDate')
                }}
                onBlur={() => markTouched('returnDate')}
                error={getFieldError('returnDate')}
              />
              <PlannerField
                label="Number of travel days"
                name="days"
                type="number"
                data={data}
                update={update}
                onBlur={() => markTouched('days')}
                placeholder="e.g. 7"
                error={getFieldError('days')}
              />
              <div className="flex items-end">
                <div className="w-full">
                  <Check
                    name="flexibleDates"
                    label="My dates are flexible"
                    data={data}
                    update={update}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Traveller Information */}
          <section className="space-y-5 pt-8">
            <SectionHeader
              number="03"
              title="Traveller Information"
              description="Let us know who is travelling so we can match rooms, transfers, and pacing."
            />
            <div className="grid gap-5 md:grid-cols-2">
              <PlannerField
                label="Adults"
                name="adults"
                type="number"
                data={data}
                update={update}
                onBlur={() => markTouched('adults')}
                placeholder="e.g. 2"
                error={getFieldError('adults')}
              />
              <PlannerField
                label="Children"
                name="children"
                type="number"
                data={data}
                update={update}
                onBlur={() => markTouched('children')}
                placeholder="e.g. 0"
                error={getFieldError('children')}
              />
              <PlannerField
                label="Children’s ages"
                name="childrenAges"
                data={data}
                update={update}
                placeholder="e.g. 4, 8"
              />
              <PlannerField
                label="Rooms"
                name="rooms"
                type="number"
                data={data}
                update={update}
                onBlur={() => markTouched('rooms')}
                placeholder="e.g. 1"
                error={getFieldError('rooms')}
              />
            </div>
          </section>

          {/* Section 4: Budget and Preferences */}
          <section className="space-y-5 pt-8">
            <SectionHeader
              number="04"
              title="Budget Preferences"
              description="Provide an indicative range to help us shortlist the right stays and experiences."
            />
            <div className="grid gap-5 md:grid-cols-2">
              <PlannerField
                label="Estimated budget"
                name="budget"
                type="number"
                data={data}
                update={update}
                onBlur={() => markTouched('budget')}
                placeholder="e.g. 150000"
                error={getFieldError('budget')}
              />
              <PlannerField
                label="Currency"
                name="currency"
                data={data}
                update={update}
                placeholder="INR"
              />
              <Choice
                name="budgetBasis"
                value="per-person"
                label="Per person"
                data={data}
                update={update}
              />
              <Choice
                name="budgetBasis"
                value="total-trip"
                label="Total trip"
                data={data}
                update={update}
              />
              <div className="md:col-span-2">
                <Check
                  name="budgetFlexible"
                  label="Budget has some flexibility"
                  data={data}
                  update={update}
                />
              </div>
            </div>
          </section>

          {/* Section 5: Accommodation Style */}
          <section className="space-y-5 pt-8">
            <SectionHeader
              number="05"
              title="Accommodation Style"
              description="Select the stay standard that best fits your journey."
            />
            <div className="grid gap-3 md:grid-cols-2">
              {ACCOMMODATION_OPTIONS.map(([value, label]) => (
                <Choice
                  key={value}
                  name="accommodation"
                  value={value}
                  label={label}
                  data={data}
                  update={update}
                />
              ))}
            </div>
          </section>

          {/* Section 6: Preferred Experiences */}
          <section className="space-y-5 pt-8">
            <SectionHeader
              number="06"
              title="Preferred Experiences"
              description="Select any themes or activities you would like woven into your itinerary."
            />
            <div className="grid gap-3 md:grid-cols-2">
              {EXPERIENCE_OPTIONS.map((label) => (
                <Check
                  key={label}
                  name={`experience_${label}`}
                  label={label}
                  data={data}
                  update={update}
                />
              ))}
            </div>
          </section>

          {/* Section 7: Additional Requirements & Contact Information */}
          <section className="space-y-5 pt-8">
            <SectionHeader
              number="07"
              title="Contact Information & Additional Requirements"
              description="Where should we send your curated travel quotation?"
            />
            <div className="grid gap-5 md:grid-cols-2">
              <PlannerField
                label="Full name *"
                name="name"
                data={data}
                update={update}
                onBlur={() => markTouched('name')}
                placeholder="Your full name"
                error={getFieldError('name')}
              />
              <PlannerField
                label="Email address *"
                name="email"
                type="email"
                data={data}
                update={update}
                onBlur={() => markTouched('email')}
                placeholder="you@example.com"
                error={getFieldError('email')}
              />
              <PlannerField
                label="Phone number *"
                name="phone"
                type="tel"
                data={data}
                update={update}
                onBlur={() => markTouched('phone')}
                placeholder="+91 98400 00000"
                error={getFieldError('phone')}
              />
              <PlannerField
                label="WhatsApp, if different"
                name="whatsapp"
                type="tel"
                data={data}
                update={update}
                onBlur={() => markTouched('whatsapp')}
                placeholder="Optional WhatsApp number"
                error={getFieldError('whatsapp')}
              />
              <div className="md:col-span-2">
                <label className="filter-label">
                  Additional requirements
                  <textarea
                    data-field="requirements"
                    rows={4}
                    className="field resize-y"
                    placeholder="Special occasions, dietary notes, flight preferences, hotel requests or pace notes…"
                    value={data.requirements ?? ''}
                    onChange={(e) => update('requirements', e.target.value)}
                  />
                </label>
              </div>
            </div>
          </section>
        </div>

        {(showClientSummaryAlert || (state.message && !state.success)) && (
          <div
            role="alert"
            className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700 space-y-1"
          >
            <p className="font-semibold">
              {state.message && !state.success
                ? state.message
                : 'Please complete the highlighted required fields before submitting.'}
            </p>
            {state.errors && Object.keys(state.errors).length > 0 && (
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {Object.entries(state.errors).map(([field, errMsg]) => (
                  <li key={field}>{errMsg}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 border-t border-[#173d3815] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-[#66736f]">
            Fields marked <span className="font-bold text-[#153b36]">*</span> are required. Our team
            reviews every request manually—no instant payment is taken.
          </p>
          <button
            type="submit"
            disabled={pending || state.success}
            className="btn-primary w-full shrink-0 justify-center px-8 py-4 text-sm sm:w-auto disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending
              ? 'Submitting request…'
              : state.success
                ? 'Request submitted'
                : 'Submit My Journey Request'}
          </button>
        </div>
      </form>
    </div>
  )
}

function SectionHeader({
  number,
  title,
  description,
}: {
  number: string
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2.5">
        <span className="rounded-full bg-[#edf1eb] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#3d5a54]">
          {number}
        </span>
        <h3 className="font-display text-2xl text-[#153b36] md:text-3xl">{title}</h3>
      </div>
      <p className="text-sm leading-6 text-[#60706c]">{description}</p>
    </div>
  )
}

function PlannerField({
  label,
  name,
  data,
  update,
  onBlur,
  type = 'text',
  placeholder,
  error,
}: {
  label: string
  name: string
  data: PlannerData
  update: (n: string, v: string) => void
  onBlur?: () => void
  type?: string
  placeholder?: string
  error?: string
}) {
  return (
    <label className="filter-label">
      {label}
      <input
        data-field={name}
        className={`field ${error ? 'border-red-500 focus:border-red-600' : ''}`}
        type={type}
        min={type === 'number' ? 0 : undefined}
        placeholder={placeholder}
        value={data[name] ?? ''}
        onChange={(e) => update(name, e.target.value)}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
      />
      {error && (
        <span className="mt-1 block text-xs font-normal normal-case tracking-normal text-red-700">
          {error}
        </span>
      )}
    </label>
  )
}

function Choice({
  name,
  value,
  label,
  data,
  update,
}: {
  name: string
  value: string
  label: string
  data: PlannerData
  update: (n: string, v: string) => void
}) {
  const active = data[name] === value
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => update(name, value)}
      className={`rounded-2xl border p-4 text-left text-sm font-semibold transition md:p-5 ${
        active
          ? 'border-[#1f6f5c] bg-[#edf5f1] text-[#123a36]'
          : 'border-[#173d3820] text-[#5b6764] hover:border-[#173d3850]'
      }`}
    >
      {active ? '✓ ' : ''}
      {label}
    </button>
  )
}

function Check({
  name,
  label,
  data,
  update,
}: {
  name: string
  label: string
  data: PlannerData
  update: (n: string, v: string) => void
}) {
  const active = data[name] === 'true'
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => update(name, active ? '' : 'true')}
      className={`rounded-2xl border p-4 text-left text-sm font-semibold transition ${
        active
          ? 'border-[#1f6f5c] bg-[#edf5f1] text-[#123a36]'
          : 'border-[#173d3820] text-[#5b6764] hover:border-[#173d3850]'
      }`}
    >
      {active ? '✓ ' : ''}
      {label}
    </button>
  )
}
