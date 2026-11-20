'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { submitEnquiry, type EnquiryState } from '@/app/(frontend)/actions'

const steps = [
  'Destination',
  'Dates',
  'Travellers',
  'Budget',
  'Stay',
  'Experiences',
  'Contact',
  'Review',
]
const initialState: EnquiryState = { success: false, message: '' }
type PlannerData = Record<string, string>

export function TripPlanner() {
  const [step, setStep] = useState(0)
  const [data, setData] = useState<PlannerData>({
    travelType: 'domestic',
    currency: 'INR',
    budgetBasis: 'total-trip',
    accommodation: 'no-preference',
  })
  const [state, action, pending] = useActionState(submitEnquiry, initialState)
  const router = useRouter()
  useEffect(() => {
    if (state.success) router.push('/enquiry-success')
  }, [state.success, router])
  const update = (name: string, value: string) =>
    setData((current) => ({ ...current, [name]: value }))
  const canContinue =
    step === 0
      ? Boolean(data.destination || data.flexibleDestination)
      : step === 6
        ? Boolean(data.name && data.email && data.phone)
        : true

  return (
    <div className="overflow-hidden rounded-[2rem] border border-[#173d3820] bg-white shadow-[0_30px_80px_rgba(19,53,48,.1)]">
      <div className="bg-[#123a36] px-6 py-6 text-white md:px-10">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-white/60">
          <span>
            Step {step + 1} of {steps.length}
          </span>
          <span>{Math.round(((step + 1) / steps.length) * 100)}% complete</span>
        </div>
        <div className="mt-4 h-1.5 rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-[#d8c9a7] transition-all"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>
        <h2 className="font-display mt-5 text-3xl">{steps[step]}</h2>
      </div>
      <form action={action} className="p-6 md:p-10">
        <input type="hidden" name="type" value="custom-trip" />
        <input type="hidden" name="tripDetails" value={JSON.stringify(data)} />
        <input type="hidden" name="destination" value={data.destination ?? ''} />
        <input type="hidden" name="name" value={data.name ?? ''} />
        <input type="hidden" name="email" value={data.email ?? ''} />
        <input type="hidden" name="phone" value={data.phone ?? ''} />
        <input type="hidden" name="whatsapp" value={data.whatsapp ?? ''} />
        <input type="hidden" name="message" value={data.requirements ?? ''} />
        <PlannerStep step={step} data={data} update={update} />
        {state.message && !state.success && (
          <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.message}</p>
        )}
        <div className="mt-10 flex items-center justify-between border-t border-[#173d3815] pt-6">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((value) => value - 1)}
            className="btn-secondary disabled:invisible"
          >
            Previous
          </button>
          {step < steps.length - 1 ? (
            <button
              type="button"
              disabled={!canContinue}
              onClick={() => setStep((value) => value + 1)}
              className="btn-primary disabled:opacity-40"
            >
              Continue
            </button>
          ) : (
            <button type="submit" disabled={pending} className="btn-primary">
              {pending ? 'Submitting request…' : 'Submit trip request'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

function PlannerStep({
  step,
  data,
  update,
}: {
  step: number
  data: PlannerData
  update: (name: string, value: string) => void
}) {
  if (step === 0)
    return (
      <div className="grid gap-5">
        <PlannerField
          label="Where would you like to go?"
          name="destination"
          data={data}
          update={update}
          placeholder="Bali, Kerala, Europe…"
        />
        <div className="grid gap-3 md:grid-cols-2">
          <Choice name="travelType" value="domestic" label="Domestic" data={data} update={update} />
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
          update={update}
        />
      </div>
    )
  if (step === 1)
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <PlannerField
          label="Departure date"
          name="departureDate"
          type="date"
          data={data}
          update={update}
        />
        <PlannerField
          label="Return date"
          name="returnDate"
          type="date"
          data={data}
          update={update}
        />
        <PlannerField
          label="Number of travel days"
          name="days"
          type="number"
          data={data}
          update={update}
        />
        <Check name="flexibleDates" label="My dates are flexible" data={data} update={update} />
      </div>
    )
  if (step === 2)
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <PlannerField label="Adults" name="adults" type="number" data={data} update={update} />
        <PlannerField label="Children" name="children" type="number" data={data} update={update} />
        <PlannerField
          label="Children’s ages"
          name="childrenAges"
          data={data}
          update={update}
          placeholder="e.g. 4, 8"
        />
        <PlannerField label="Rooms" name="rooms" type="number" data={data} update={update} />
      </div>
    )
  if (step === 3)
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <PlannerField
          label="Estimated budget"
          name="budget"
          type="number"
          data={data}
          update={update}
        />
        <PlannerField label="Currency" name="currency" data={data} update={update} />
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
        <Check
          name="budgetFlexible"
          label="Budget has some flexibility"
          data={data}
          update={update}
        />
      </div>
    )
  if (step === 4)
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {[
          ['smart', 'Smart & Affordable'],
          ['comfort', 'Comfort & Convenience'],
          ['premium', 'Premium Experiences'],
          ['no-preference', 'No preference'],
        ].map(([value, label]) => (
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
    )
  if (step === 5)
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {[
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
        ].map((label) => (
          <Check
            key={label}
            name={`experience_${label}`}
            label={label}
            data={data}
            update={update}
          />
        ))}
      </div>
    )
  if (step === 6)
    return (
      <div className="grid gap-5 md:grid-cols-2">
        <PlannerField label="Full name *" name="name" data={data} update={update} />
        <PlannerField
          label="Email address *"
          name="email"
          type="email"
          data={data}
          update={update}
        />
        <PlannerField label="Phone number *" name="phone" type="tel" data={data} update={update} />
        <PlannerField
          label="WhatsApp, if different"
          name="whatsapp"
          type="tel"
          data={data}
          update={update}
        />
        <div className="md:col-span-2">
          <PlannerField
            label="Additional requirements"
            name="requirements"
            data={data}
            update={update}
          />
        </div>
      </div>
    )
  return (
    <div>
      <p className="mb-6 leading-7 text-[#60706c]">
        Review your preferences. Use Previous to make changes before sending your request.
      </p>
      <dl className="grid gap-3 md:grid-cols-2">
        {Object.entries(data)
          .filter(([, value]) => value)
          .map(([key, value]) => (
            <div key={key} className="rounded-xl bg-[#edf1eb] p-4">
              <dt className="text-[10px] font-bold uppercase tracking-widest text-[#7a8582]">
                {key.replaceAll('_', ' ')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#23443f]">
                {value === 'true' ? 'Yes' : value}
              </dd>
            </div>
          ))}
      </dl>
    </div>
  )
}

function PlannerField({
  label,
  name,
  data,
  update,
  type = 'text',
  placeholder,
}: {
  label: string
  name: string
  data: PlannerData
  update: (n: string, v: string) => void
  type?: string
  placeholder?: string
}) {
  return (
    <label className="filter-label">
      {label}
      <input
        className="field"
        type={type}
        min={type === 'number' ? 0 : undefined}
        placeholder={placeholder}
        value={data[name] ?? ''}
        onChange={(e) => update(name, e.target.value)}
      />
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
      onClick={() => update(name, value)}
      className={`rounded-2xl border p-5 text-left text-sm font-semibold transition ${active ? 'border-[#1f6f5c] bg-[#edf5f1] text-[#123a36]' : 'border-[#173d3820] text-[#5b6764]'}`}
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
      onClick={() => update(name, active ? '' : 'true')}
      className={`rounded-2xl border p-4 text-left text-sm font-semibold transition ${active ? 'border-[#1f6f5c] bg-[#edf5f1] text-[#123a36]' : 'border-[#173d3820] text-[#5b6764]'}`}
    >
      {active ? '✓ ' : ''}
      {label}
    </button>
  )
}
