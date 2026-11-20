import type { CollectionConfig } from 'payload'

const staffOnly = ({ req: { user } }: { req: { user?: unknown } }) => Boolean(user)

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  admin: { useAsTitle: 'name', group: 'Customer Enquiries' },
  access: {
    create: () => true,
    read: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [
    {
      name: 'type',
      type: 'select',
      required: true,
      options: ['general', 'package', 'custom-trip', 'partnership'],
    },
    { name: 'name', type: 'text', required: true, maxLength: 120 },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text', required: true, maxLength: 30 },
    { name: 'whatsapp', type: 'text', maxLength: 30 },
    { name: 'subject', type: 'text', maxLength: 160 },
    { name: 'message', type: 'textarea', maxLength: 4000 },
    { name: 'packageName', type: 'text', maxLength: 180 },
    { name: 'packageIdentifier', type: 'text', maxLength: 80 },
    { name: 'destination', type: 'text', maxLength: 250 },
    { name: 'preferredDate', type: 'date' },
    { name: 'adults', type: 'number', min: 0, max: 100 },
    { name: 'children', type: 'number', min: 0, max: 100 },
    { name: 'companyName', type: 'text', maxLength: 180 },
    { name: 'businessType', type: 'text', maxLength: 120 },
    { name: 'collaborationInterest', type: 'text', maxLength: 300 },
    { name: 'tripDetails', type: 'json' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      access: { create: () => false, update: staffOnly },
      options: ['new', 'reviewing', 'quoted', 'closed'],
    },
    {
      name: 'submittedAt',
      type: 'date',
      access: { create: () => false, update: () => false },
      hooks: { beforeChange: [() => new Date().toISOString()] },
    },
  ],
}
