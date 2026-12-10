'use server'

const BACKEND_API_BASE = (process.env.API_BASE_URL || 'http://127.0.0.1:5000').replace(/\/$/, '')

export type EnquiryState = {
  success: boolean
  message: string
  errors?: Record<string, string>
}

const clean = (value: unknown, max = 4000) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[+\d][\d\s()-]{7,24}$/

export async function submitEnquiry(
  _previous: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  const type = clean(formData.get('type'), 30)
  const allowedTypes = ['general', 'package', 'custom-trip', 'partnership'] as const
  const name = clean(formData.get('name'), 120)
  const email = clean(formData.get('email'), 180).toLowerCase()
  const phone = clean(formData.get('phone'), 30)
  const message = clean(formData.get('message'))
  const errors: Record<string, string> = {}

  if (!allowedTypes.includes(type as (typeof allowedTypes)[number]))
    errors.type = 'Invalid enquiry type.'
  if (name.length < 2) errors.name = 'Please enter your full name.'
  if (!emailPattern.test(email)) errors.email = 'Enter a valid email address.'
  if (!phonePattern.test(phone)) errors.phone = 'Enter a valid phone number.'
  if (type !== 'custom-trip' && !message) {
    errors.message = 'Please enter a message or enquiry details.'
  }
  if (Object.keys(errors).length) {
    return { success: false, message: 'Please correct the highlighted fields.', errors }
  }

  const numberOrUndefined = (key: string) => {
    const raw = clean(formData.get(key), 5)
    if (!raw) return undefined
    const number = Number(raw)
    return Number.isFinite(number) && number >= 0 && number <= 100 ? number : undefined
  }

  const tripDetailsRaw = clean(formData.get('tripDetails'), 12000)
  let tripDetails: Record<string, unknown> | undefined
  if (tripDetailsRaw) {
    try {
      const parsed: unknown = JSON.parse(tripDetailsRaw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        tripDetails = parsed as Record<string, unknown>
      }
    } catch {
      return { success: false, message: 'The trip details could not be validated.' }
    }
  }

  try {
    const res = await fetch(`${BACKEND_API_BASE}/api/public/enquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      cache: 'no-store',
      body: JSON.stringify({
        type: type as (typeof allowedTypes)[number],
        name,
        email,
        phone,
        whatsapp: clean(formData.get('whatsapp'), 30) || undefined,
        subject: clean(formData.get('subject'), 160) || undefined,
        message: message || undefined,
        packageName: clean(formData.get('packageName'), 180) || undefined,
        packageIdentifier: clean(formData.get('packageIdentifier'), 80) || undefined,
        destination: clean(formData.get('destination'), 250) || undefined,
        preferredDate: clean(formData.get('preferredDate'), 40) || undefined,
        adults: numberOrUndefined('adults'),
        children: numberOrUndefined('children'),
        companyName: clean(formData.get('companyName'), 180) || undefined,
        businessType: clean(formData.get('businessType'), 120) || undefined,
        collaborationInterest: clean(formData.get('collaborationInterest'), 300) || undefined,
        submissionToken: clean(formData.get('submissionToken'), 80) || undefined,
        tripDetails,
      }),
    })

    const data = (await res.json().catch(() => null)) as {
      success?: boolean
      message?: string
      error?: string
      errors?: Record<string, string>
    } | null

    if (!res.ok) {
      return {
        success: false,
        message:
          data?.error ||
          'We could not submit your enquiry. Please try again or contact us by phone or WhatsApp.',
        errors: data?.errors,
      }
    }

    return {
      success: true,
      message:
        data?.message ||
        'Your enquiry has been received. Our team will review it and prepare the next steps.',
    }
  } catch (err) {
    console.error('[submitEnquiry] Express API submission failed:', (err as Error).message)
    return {
      success: false,
      message:
        'We could not submit your enquiry. Please try again or contact us by phone or WhatsApp.',
    }
  }
}
