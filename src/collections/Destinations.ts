import type { CollectionConfig } from 'payload'
import { revalidateTravelChange, revalidateTravelDelete } from '@/hooks/revalidateTravel'

export const Destinations: CollectionConfig = {
  slug: 'destinations',
  admin: { useAsTitle: 'name', group: 'Travel Content' },
  access: { read: () => true },
  hooks: {
    afterChange: [revalidateTravelChange('destinations')],
    afterDelete: [revalidateTravelDelete('destinations')],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Domestic', value: 'domestic' },
        { label: 'International', value: 'international' },
      ],
    },
    { name: 'countryOrRegion', type: 'text', required: true },
    { name: 'category', type: 'text', required: true },
    { name: 'shortDescription', type: 'textarea', required: true },
    { name: 'introduction', type: 'textarea', required: true },
    { name: 'heroImage', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'highlights',
      type: 'array',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'attractions',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'textarea' },
      ],
    },
    { name: 'bestTime', type: 'text' },
    { name: 'recommendedDuration', type: 'text' },
    {
      name: 'travelTips',
      type: 'array',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'gallery',
      type: 'array',
      fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
    },
    { name: 'featured', type: 'checkbox', defaultValue: false },
  ],
}
