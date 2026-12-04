'use client'

import { useActionState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { submitEnquiry, type EnquiryState } from '@/app/(frontend)/actions'

const initialState: EnquiryState = { success: false, message: '' }

export function EnquiryForm({
  type = 'general',
  packageInfo,
  partnership = false,
}: {
  type?: 'general' | 'package' | 'partnership'
  packageInfo?: { title: string; identifier: string; destination: string }
  partnership?: boolean
}) {
  const [state, action, pending] = useActionState(submitEnquiry, initialState)
  const router = useRouter()
  const sent = useRef(false)
  useEffect(() => {
    if (state.success && !sent.current) {
      sent.current = true
      router.push('/enquiry-success')
    }
  }, [state.success, router])

  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="type" value={type} />
      {packageInfo && (
        <>
          <input type="hidden" name="packageName" value={packageInfo.title} />
          <input type="hidden" name="packageIdentifier" value={packageInfo.identifier} />
          <input type="hidden" name="destination" value={packageInfo.destination} />
          <div className="rounded-2xl bg-[#edf1eb] p-4 text-sm text-[#294a45]">
            <strong>{packageInfo.title}</strong>
            <br />
            {packageInfo.identifier} · {packageInfo.destination}
          </div>
        </>
      )}
      {partnership && (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Company name" name="companyName" required />
          <Field label="Business type" name="businessType" required />
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <Field
          label={partnership ? 'Contact person' : 'Full name'}
          name="name"
          required
          error={state.errors?.name}
        />
        <Field
          label={partnership ? 'Business email' : 'Email address'}
          name="email"
          type="email"
          required
          error={state.errors?.email}
        />
        <Field label="Phone number" name="phone" type="tel" required error={state.errors?.phone} />
        {type === 'package' ? (
          <Field label="Preferred travel date" name="preferredDate" type="date" />
        ) : (
          <Field label="Subject" name="subject" />
        )}
      </div>
      {type === 'package' && (
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Adults" name="adults" type="number" />
          <Field label="Children" name="children" type="number" />
        </div>
      )}
      {partnership && <Field label="Collaboration interest" name="collaborationInterest" />}
      <label className="grid gap-2 text-sm font-semibold text-[#23443f]">
        <span>
          {type === 'package' ? 'Additional requirements' : 'Message'}{' '}
          <span className="text-[#986c3d]">*</span>
        </span>
        <textarea name="message" required rows={5} className="field resize-y" />
        {state.errors?.message && (
          <span className="text-xs font-normal text-red-700">{state.errors.message}</span>
        )}
      </label>
      {state.message && !state.success && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {state.message}
        </p>
      )}
      <button
        disabled={pending || state.success}
        className="btn-primary justify-center disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending
          ? 'Submitting securely…'
          : state.success
            ? 'Submitted'
            : type === 'package'
              ? 'Send package enquiry'
              : partnership
                ? 'Send partnership enquiry'
                : 'Send enquiry'}
      </button>
    </form>
  )
}

function Field({
  label,
  name,
  type = 'text',
  required,
  error,
}: {
  label: string
  name: string
  type?: string
  required?: boolean
  error?: string
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-[#23443f]">
      {label}
      {required && <span className="sr-only"> required</span>}
      <input
        className="field"
        name={name}
        type={type}
        required={required}
        min={type === 'number' ? 0 : undefined}
      />
      {error && <span className="text-xs font-normal text-red-700">{error}</span>}
    </label>
  )
}
