import type { CollectionConfig } from 'payload'
import { revalidateTravelChange, revalidateTravelDelete } from '@/hooks/revalidateTravel'

export const Packages: CollectionConfig = {
  slug: 'packages',
  admin: { useAsTitle: 'title', group: 'Travel Content' },
  access: { read: () => true },
  hooks: {
    afterChange: [revalidateTravelChange('packages')],
    afterDelete: [revalidateTravelDelete('packages')],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'identifier', type: 'text', required: true, unique: true },
    { name: 'destination', type: 'relationship', relationTo: 'destinations', required: true },
    {
      name: 'travelType',
      type: 'select',
      required: true,
      options: [
        { label: 'Domestic', value: 'domestic' },
        { label: 'International', value: 'international' },
      ],
    },
    {
      name: 'collection',
      type: 'select',
      required: true,
      options: ['romance', 'family', 'explore', 'adventure', 'luxe', 'escape', 'cultural'],
    },
    { name: 'coverImage', type: 'upload', relationTo: 'media', required: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'days', type: 'number', required: true, min: 1 },
    { name: 'nights', type: 'number', required: true, min: 0 },
    { name: 'startingPrice', type: 'number', required: true, min: 0 },
    {
      name: 'priceBasis',
      type: 'select',
      required: true,
      options: ['per-person', 'per-couple', 'per-group'],
    },
    {
      name: 'accommodationCategory',
      type: 'select',
      required: true,
      options: [
        { label: 'Smart & Affordable', value: 'smart' },
        { label: 'Comfort & Convenience', value: 'comfort' },
        { label: 'Premium Experiences', value: 'premium' },
      ],
    },
    {
      name: 'highlights',
      type: 'array',
      required: true,
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'itinerary',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'day', type: 'number', required: true },
        { name: 'title', type: 'text', required: true },
        { name: 'location', type: 'text', required: true },
        { name: 'description', type: 'textarea', required: true },
        {
          name: 'activities',
          type: 'array',
          fields: [{ name: 'text', type: 'text', required: true }],
        },
        { name: 'transfer', type: 'text' },
        {
          name: 'meals',
          type: 'select',
          hasMany: true,
          options: ['Breakfast', 'Lunch', 'Dinner'],
        },
        { name: 'accommodation', type: 'text' },
        { name: 'notes', type: 'textarea' },
      ],
    },
    {
      name: 'accommodation',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'category', type: 'text', required: true },
        { name: 'nights', type: 'number', required: true },
        { name: 'room', type: 'text' },
      ],
    },
    {
      name: 'inclusions',
      type: 'array',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'exclusions',
      type: 'array',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'importantNotes',
      type: 'array',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    { name: 'featured', type: 'checkbox', defaultValue: false },
  ],
}
