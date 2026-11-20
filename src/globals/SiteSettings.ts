import { revalidateTag } from 'next/cache'
import type { GlobalConfig } from 'payload'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Escapde Site Settings',
  admin: { group: 'Brand' },
  access: { read: () => true },
  hooks: {
    afterChange: [
      ({ doc }) => {
        revalidateTag('site-settings', 'max')
        return doc
      },
    ],
  },
  fields: [
    { name: 'brandName', type: 'text', required: true, defaultValue: 'Escapde Travels' },
    {
      name: 'tagline',
      type: 'text',
      required: true,
      defaultValue: 'Where Every Journeys Perfectly Mapped',
    },
    { name: 'phone', type: 'text', required: true, defaultValue: '+91 93427 31932' },
    {
      name: 'email',
      type: 'email',
      required: true,
      defaultValue: 'bookingbyescapde@gmail.com',
    },
    { name: 'instagram', type: 'text', required: true, defaultValue: '@escapde.planners' },
    {
      name: 'address',
      type: 'textarea',
      required: true,
      defaultValue: '1836, Thadagam Road, Kovilmedu, Coimbatore, India.',
    },
    {
      name: 'businessHours',
      type: 'text',
      admin: { description: 'Add confirmed business hours when available.' },
    },
  ],
}
