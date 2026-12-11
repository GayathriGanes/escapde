import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  ApiError,
  mediaApi,
  type ApiAccommodationStay,
  type ApiDestination,
  type ApiItineraryDay,
  type ApiMedia,
  type ApiPackage,
  type ApiPackageSection,
  type ApiTextEntry,
  type PackageFormPayload,
  type PackageSectionType,
  type PublishingStatus,
} from '../../lib/api'
import { Drawer } from '../ui/Drawer'
import { RichTextEditor } from '../ui/RichTextEditor'
import { ConfirmationDialog } from '../destinations/ConfirmationDialog'
import { VisibilityToggle } from '../destinations/VisibilityToggle'
import { slugifyName } from '../destinations/helpers'

interface PackageFormDrawerProps {
  isOpen: boolean
  onClose: () => void
  mode: 'create' | 'edit'
  initialPackage?: ApiPackage | null
  initialTab?: 'details' | 'itinerary'
  allDestinations: ApiDestination[]
  allMedia: ApiMedia[]
  onMediaUploaded: (media: ApiMedia) => void
  onSave: (payload: PackageFormPayload, existingId?: string) => Promise<void>
}

const COLLECTIONS = ['romance', 'family', 'explore', 'adventure', 'luxe', 'escape', 'cultural'] as const
const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner'] as const

const PREDEFINED_SECTION_DEFAULTS: Array<{
  id: string
  sectionType: Exclude<PackageSectionType, 'custom'>
  title: string
  placeholder: string
}> = [
  {
    id: 'predef-highlights',
    sectionType: 'highlights',
    title: 'Trip Highlights',
    placeholder: 'e.g., Scenic Alpine panoramic rail journey',
  },
  {
    id: 'predef-inclusions',
    sectionType: 'inclusions',
    title: 'Inclusions',
    placeholder: 'e.g., Daily breakfast & private transfers',
  },
  {
    id: 'predef-exclusions',
    sectionType: 'exclusions',
    title: 'Exclusions',
    placeholder: 'e.g., International airfare & visa fees',
  },
  {
    id: 'predef-notes',
    sectionType: 'notes',
    title: 'Important Notes',
    placeholder: 'e.g., Indicative pricing based on twin sharing',
  },
  {
    id: 'predef-accommodation',
    sectionType: 'accommodation',
    title: 'Accommodation & Stays',
    placeholder: '',
  },
]

function buildDefaultPackageSections(pkg?: ApiPackage | null): ApiPackageSection[] {
  if (pkg?.packageSections && pkg.packageSections.length > 0) {
    return [...pkg.packageSections]
      .sort((a, b) => a.order - b.order)
      .map((sec, idx) => ({
        ...sec,
        order: idx + 1,
        points: sec.points ? [...sec.points] : [],
      }))
  }

  return PREDEFINED_SECTION_DEFAULTS.map((def, idx) => ({
    id: def.id,
    sectionType: def.sectionType,
    kind: 'predefined',
    title: def.title,
    visible: true,
    order: idx + 1,
    points:
      def.sectionType === 'highlights'
        ? pkg?.highlights || []
        : def.sectionType === 'inclusions'
          ? pkg?.inclusions || []
          : def.sectionType === 'exclusions'
            ? pkg?.exclusions || []
            : def.sectionType === 'notes'
              ? pkg?.importantNotes || []
              : [],
  }))
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export const PackageFormDrawer: React.FC<PackageFormDrawerProps> = ({
  isOpen,
  onClose,
  mode,
  initialPackage,
  initialTab = 'details',
  allDestinations,
  allMedia,
  onMediaUploaded,
  onSave,
}) => {
  const [drawerTab, setDrawerTab] = useState<'details' | 'itinerary'>(initialTab)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [destinationId, setDestinationId] = useState<string>('')
  const [travelType, setTravelType] = useState<'domestic' | 'international'>('international')
  const [collection, setCollection] = useState<string>('explore')
  const [accommodationCategory, setAccommodationCategory] = useState<'smart' | 'comfort' | 'premium'>('comfort')
  const [days, setDays] = useState(5)
  const [nights, setNights] = useState(4)
  const [startingPrice, setStartingPrice] = useState<string>('0')
  const [showPrice, setShowPrice] = useState(true)
  const [isEnquiryOnlyPrice, setIsEnquiryOnlyPrice] = useState(false)
  const [priceBasis, setPriceBasis] = useState<'per-person' | 'per-couple' | 'per-group'>('per-person')
  const [featured, setFeatured] = useState(false)
  const [status, setStatus] = useState<PublishingStatus>('DRAFT')
  const [coverImageId, setCoverImageId] = useState<string | null>(null)
  const [summary, setSummary] = useState('')

  const [packageSections, setPackageSections] = useState<ApiPackageSection[]>([])
  const [accommodation, setAccommodation] = useState<ApiAccommodationStay[]>([])
  const [itinerary, setItinerary] = useState<ApiItineraryDay[]>([])
  const [pendingDeleteSectionId, setPendingDeleteSectionId] = useState<string | null>(null)

  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setDrawerTab(initialTab)
    setFormError(null)
    setCoverPickerOpen(false)

    if (mode === 'edit' && initialPackage) {
      setTitle(initialPackage.title)
      setSlug(initialPackage.slug)
      setSlugTouched(true)
      setIdentifier(initialPackage.identifier)
      setDestinationId(initialPackage.destinationId || '')
      setTravelType(initialPackage.travelType)
      setCollection(initialPackage.collection)
      setAccommodationCategory(initialPackage.accommodationCategory)
      setDays(initialPackage.days)
      setNights(initialPackage.nights)
      setStartingPrice(String(initialPackage.startingPrice ?? 0))
      setShowPrice(initialPackage.showPrice !== false)
      setIsEnquiryOnlyPrice(initialPackage.isEnquiryOnlyPrice)
      setPriceBasis(initialPackage.priceBasis)
      setFeatured(initialPackage.featured)
      setStatus(initialPackage.status)
      setCoverImageId(initialPackage.coverImageId || null)
      setSummary(initialPackage.summary || '')
      setPackageSections(buildDefaultPackageSections(initialPackage))
      setAccommodation(initialPackage.accommodation || [])
      setItinerary(initialPackage.itinerary || [])
      setPendingDeleteSectionId(null)
    } else {
      setTitle('')
      setSlug('')
      setSlugTouched(false)
      setIdentifier(`ESC-${Math.floor(100 + Math.random() * 900)}`)
      setDestinationId(allDestinations[0]?.id || '')
      setTravelType('international')
      setCollection('explore')
      setAccommodationCategory('comfort')
      setDays(5)
      setNights(4)
      setStartingPrice('45000')
      setShowPrice(true)
      setIsEnquiryOnlyPrice(false)
      setPriceBasis('per-person')
      setFeatured(false)
      setStatus('DRAFT')
      setCoverImageId(null)
      setSummary('')
      setPackageSections(buildDefaultPackageSections(null))
      setAccommodation([])
      setPendingDeleteSectionId(null)
      setItinerary([
        {
          id: makeId('day'),
          day: 1,
          title: 'Arrival & Welcome',
          location: '',
          description: 'Arrival and transfer to your hotel.',
          transfer: 'Private airport transfer',
          meals: [],
          activities: [],
          accommodation: '',
          notes: '',
        },
      ])
    }
  }, [isOpen, mode, initialPackage, initialTab, allDestinations])

  const mediaMap = useMemo(() => new Map(allMedia.map((m) => [m.id, m])), [allMedia])
  const selectedCover = coverImageId ? mediaMap.get(coverImageId) || null : null

  const handleTitleChange = (val: string) => {
    setTitle(val)
    if (!slugTouched) setSlug(slugifyName(val))
  }

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingCover(true)
    setFormError(null)
    try {
      const { media } = await mediaApi.uploadFile(file, title ? `${title} package cover` : undefined)
      onMediaUploaded(media)
      setCoverImageId(media.id)
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to upload cover image.')
    } finally {
      setUploadingCover(false)
    }
  }

  const reindexDays = (list: ApiItineraryDay[]): ApiItineraryDay[] =>
    list.map((d, i) => ({ ...d, day: i + 1 }))

  const addDay = () => {
    const nextNum = itinerary.length + 1
    setItinerary((prev) => [
      ...prev,
      {
        id: makeId('day'),
        day: nextNum,
        title: `Day ${nextNum} Experience`,
        location: '',
        description: '',
        transfer: null,
        meals: ['Breakfast'],
        activities: [],
        accommodation: null,
        notes: null,
      },
    ])
  }

  const updateDay = (dayId: string, patch: Partial<ApiItineraryDay>) => {
    setItinerary((prev) => prev.map((d) => (d.id === dayId ? { ...d, ...patch } : d)))
  }

  const moveDay = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= itinerary.length) return
    const copy = [...itinerary]
    const [moved] = copy.splice(index, 1)
    copy.splice(target, 0, moved)
    setItinerary(reindexDays(copy))
  }

  const removeDay = (dayId: string) => {
    setItinerary((prev) => reindexDays(prev.filter((d) => d.id !== dayId)))
  }

  const toggleDayMeal = (dayId: string, meal: string) => {
    setItinerary((prev) =>
      prev.map((d) => {
        if (d.id !== dayId) return d
        const has = d.meals.includes(meal)
        return { ...d, meals: has ? d.meals.filter((m) => m !== meal) : [...d.meals, meal] }
      }),
    )
  }

  const updatePackageSection = (sectionId: string, patch: Partial<ApiPackageSection>) => {
    setPackageSections((prev) =>
      prev.map((sec) => (sec.id === sectionId ? { ...sec, ...patch } : sec)),
    )
  }

  const movePackageSection = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= packageSections.length) return
    setPackageSections((prev) => {
      const copy = [...prev]
      const [moved] = copy.splice(index, 1)
      copy.splice(target, 0, moved)
      return copy.map((sec, idx) => ({ ...sec, order: idx + 1 }))
    })
  }

  const addCustomSection = () => {
    setPackageSections((prev) => [
      ...prev,
      {
        id: makeId('csec'),
        sectionType: 'custom',
        kind: 'custom',
        title: '',
        visible: true,
        order: prev.length + 1,
        points: [{ id: makeId('txt'), text: '' }],
      },
    ])
  }

  const addSectionPoint = (sectionId: string) => {
    setPackageSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? { ...sec, points: [...sec.points, { id: makeId('txt'), text: '' }] }
          : sec,
      ),
    )
  }

  const updateSectionPoint = (sectionId: string, pointIndex: number, text: string) => {
    setPackageSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              points: sec.points.map((pt, i) => (i === pointIndex ? { ...pt, text } : pt)),
            }
          : sec,
      ),
    )
  }

  const removeSectionPoint = (sectionId: string, pointIndex: number) => {
    setPackageSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? { ...sec, points: sec.points.filter((_, i) => i !== pointIndex) }
          : sec,
      ),
    )
  }

  const confirmRemoveCustomSection = () => {
    if (!pendingDeleteSectionId) return
    setPackageSections((prev) =>
      prev
        .filter((sec) => sec.id !== pendingDeleteSectionId)
        .map((sec, idx) => ({ ...sec, order: idx + 1 })),
    )
    setPendingDeleteSectionId(null)
  }

  const getPlaceholderForSection = (sectionType: PackageSectionType) =>
    PREDEFINED_SECTION_DEFAULTS.find((d) => d.sectionType === sectionType)?.placeholder ||
    'e.g., Private candlelight dinner on the beach'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (title.trim().length < 2) {
      setDrawerTab('details')
      setFormError('Package title must be at least 2 characters.')
      return
    }
    const cleanSlug = slugifyName(slug)
    if (!cleanSlug) {
      setDrawerTab('details')
      setFormError('Valid URL slug is required.')
      return
    }
    if (!identifier.trim()) {
      setDrawerTab('details')
      setFormError('Package code / identifier is required.')
      return
    }

    const parsedPrice = startingPrice.trim() === '' ? null : Number(startingPrice)
    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      setDrawerTab('details')
      setFormError('Starting price must be a valid non-negative number.')
      return
    }

    const customMissingTitle = packageSections.find(
      (sec) =>
        sec.sectionType === 'custom' &&
        !sec.title.trim() &&
        sec.points.some((p) => p.text.trim().length > 0),
    )
    if (customMissingTitle) {
      setDrawerTab('details')
      setFormError('Please enter a Section Title for all custom sections that contain points.')
      return
    }

    const normalizedSections: ApiPackageSection[] = packageSections
      .filter((sec) => sec.sectionType !== 'custom' || sec.title.trim().length > 0)
      .map((sec, idx) => ({
        ...sec,
        title: sec.title.trim(),
        order: idx + 1,
        points:
          sec.sectionType === 'accommodation'
            ? []
            : sec.points
                .map((p) => ({ ...p, text: p.text.trim() }))
                .filter((p) => p.text.length > 0),
      }))

    const pointsFor = (sectionType: PackageSectionType) =>
      normalizedSections.find((s) => s.sectionType === sectionType)?.points ?? []

    setIsSaving(true)
    try {
      await onSave(
        {
          title: title.trim(),
          slug: cleanSlug,
          identifier: identifier.trim().toUpperCase(),
          destinationId: destinationId || null,
          travelType,
          collection,
          summary: summary.trim(),
          days: Math.max(1, Number(days) || 1),
          nights: Math.max(0, Number(nights) || 0),
          startingPrice: parsedPrice,
          showPrice,
          isEnquiryOnlyPrice,
          priceBasis,
          accommodationCategory,
          featured,
          status,
          coverImageId: coverImageId || null,
          highlights: pointsFor('highlights'),
          inclusions: pointsFor('inclusions'),
          exclusions: pointsFor('exclusions'),
          importantNotes: pointsFor('notes'),
          packageSections: normalizedSections,
          accommodation: accommodation.filter((a) => a.name.trim().length > 0),
          itinerary: reindexDays(itinerary.filter((d) => d.title.trim().length > 0)),
        },
        initialPackage?.id,
      )
      onClose()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save travel package.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Create Travel Package' : `Edit Package: ${initialPackage?.title}`}
      subtitle={
        mode === 'create'
          ? 'Configure package details, INR pricing visibility, stays, and day-by-day itinerary.'
          : `${initialPackage?.identifier} • Package ID: ${initialPackage?.id}`
      }
      maxWidth="5xl"
      footer={
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-5 py-2.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="package-editor-form"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-5 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] shadow-xs disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isSaving
                ? 'Saving to PostgreSQL...'
                : mode === 'create'
                  ? 'Create Package'
                  : 'Save Package Changes'}
            </span>
          </button>
        </div>
      }
    >
      <form id="package-editor-form" onSubmit={handleSubmit} className="space-y-5 text-xs text-[#29271F]">
        {/* Top Editor Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E8E2D8] pb-3">
          <button
            type="button"
            onClick={() => setDrawerTab('details')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              drawerTab === 'details'
                ? 'bg-[#915C27] text-[#FFFDFC]'
                : 'border border-[#DDD6CB] bg-[#FAF8F4] text-[#514A41] hover:bg-[#F2EEE7]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Package Details & Pricing</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerTab('itinerary')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              drawerTab === 'itinerary'
                ? 'bg-[#647332] text-[#FFFDFC]'
                : 'border border-[#DDD6CB] bg-[#FAF8F4] text-[#514A41] hover:bg-[#F2EEE7]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Day-by-Day Itinerary ({itinerary.length} Days)</span>
          </button>
        </div>

        {formError && (
          <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-4 py-3 text-xs font-medium text-[#A33E32]">
            {formError}
          </div>
        )}

        {drawerTab === 'details' ? (
          <div className="space-y-5">
            {/* 1. Core Identity */}
            <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-4">
              <h4 className="text-sm font-bold text-[#29271F] font-display border-b border-[#E8E2D8] pb-2">
                Basic Information & Classification
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Package Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g., Kerala Backwater Escape"
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))
                    }}
                    placeholder="kerala-backwater-escape"
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Package Identifier Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
                    placeholder="ESC-KL-001"
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Linked Destination
                  </label>
                  <select
                    value={destinationId}
                    onChange={(e) => setDestinationId(e.target.value)}
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  >
                    <option value="">Unassigned</option>
                    {allDestinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.countryOrRegion})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Travel Type
                  </label>
                  <select
                    value={travelType}
                    onChange={(e) =>
                      setTravelType(e.target.value as 'domestic' | 'international')
                    }
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  >
                    <option value="domestic">Domestic</option>
                    <option value="international">International</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Collection Mood
                  </label>
                  <select
                    value={collection}
                    onChange={(e) => setCollection(e.target.value)}
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs capitalize"
                  >
                    {COLLECTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Accommodation Category
                  </label>
                  <select
                    value={accommodationCategory}
                    onChange={(e) =>
                      setAccommodationCategory(e.target.value as 'smart' | 'comfort' | 'premium')
                    }
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  >
                    <option value="smart">Smart & Affordable</option>
                    <option value="comfort">Comfort & Convenience</option>
                    <option value="premium">Premium Experiences</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                      Days *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={days}
                      onChange={(e) => setDays(parseInt(e.target.value) || 1)}
                      className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                      Nights *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={nights}
                      onChange={(e) => setNights(parseInt(e.target.value) || 0)}
                      className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                  Package Summary
                </label>
                <RichTextEditor
                  value={summary}
                  onChange={setSummary}
                  placeholder="Describe the journey pace, highlights, and travel style..."
                  ariaLabel="Package summary"
                />
              </div>
            </section>

            {/* 2. Pricing & Hide/Show Toggle */}
            <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-2">
                <h4 className="text-sm font-bold text-[#29271F] font-display">
                  Pricing & Public Visibility
                </h4>
                <VisibilityToggle
                  size="sm"
                  visible={showPrice}
                  ariaLabel="Price visibility on website"
                  onChange={setShowPrice}
                />
              </div>

              {!showPrice && (
                <div className="rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3.5 py-2 text-[11px] font-medium text-[#82520F]">
                  Price is set to <strong>Hide on Website</strong>. Public visitors will see
                  &quot;Price on request&quot; instead of the amount below.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                      Starting Price (INR ₹)
                    </label>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="100"
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value)}
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#915C27]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                    Price Basis
                  </label>
                  <select
                    value={priceBasis}
                    onChange={(e) =>
                      setPriceBasis(e.target.value as 'per-person' | 'per-couple' | 'per-group')
                    }
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  >
                    <option value="per-person">Per Person</option>
                    <option value="per-couple">Per Couple</option>
                    <option value="per-group">Per Group</option>
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#514A41]">
                    <input
                      type="checkbox"
                      checked={isEnquiryOnlyPrice}
                      onChange={(e) => setIsEnquiryOnlyPrice(e.target.checked)}
                      className="h-4 w-4 rounded border-[#8E8476] accent-[#915C27]"
                    />
                    <span>Enquiry-only custom quote label</span>
                  </label>
                </div>
              </div>
            </section>

            {/* 3. Cover Image */}
            <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#29271F] font-display">Package Cover Image</h4>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]">
                    <Upload className="h-3.5 w-3.5 text-[#915C27]" />
                    <span>{uploadingCover ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={handleCoverUpload}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setCoverPickerOpen(!coverPickerOpen)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3 py-1.5 text-xs font-semibold text-[#FFFDFC]"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{coverPickerOpen ? 'Hide Library' : 'Select from Media'}</span>
                  </button>
                </div>
              </div>

              {selectedCover ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={selectedCover.url}
                      alt={selectedCover.alt}
                      className="h-12 w-16 rounded-lg object-cover border border-[#DDD6CB]"
                    />
                    <span className="truncate font-semibold">{selectedCover.filename}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoverImageId(null)}
                    className="rounded p-1 text-[#A33E32] hover:bg-[#FCF0ED]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-[#746B60] italic">No cover image selected.</p>
              )}

              {coverPickerOpen && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {allMedia.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setCoverImageId(m.id)
                        setCoverPickerOpen(false)
                      }}
                      className={`overflow-hidden rounded-xl border text-left ${
                        coverImageId === m.id ? 'border-[#915C27] ring-2 ring-[#915C27]/40' : 'border-[#DDD6CB]'
                      }`}
                    >
                      <img src={m.url} alt={m.alt} className="aspect-[4/3] w-full object-cover" />
                      <p className="truncate px-2 py-1 text-[10px]">{m.filename}</p>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Predefined & Customizable Package Sections */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
                <div>
                  <h4 className="text-sm font-bold text-[#29271F] font-display">
                    Package Sections &amp; Website Visibility ({packageSections.length})
                  </h4>
                  <p className="text-[11px] text-[#746B60]">
                    Customize section visibility, reorder display order on the public page, or create custom sections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addCustomSection}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#647332] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28] transition-colors shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Custom Section</span>
                </button>
              </div>

              <div className="space-y-3">
                {packageSections.map((sec, idx) => {
                  const isCustom = sec.sectionType === 'custom'
                  const isAccommodation = sec.sectionType === 'accommodation'
                  const itemCount = isAccommodation ? accommodation.length : sec.points.length

                  return (
                    <div
                      key={sec.id}
                      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                        sec.visible
                          ? isAccommodation
                            ? 'border-[#DDD6CB] bg-[#FAF8F4]'
                            : 'border-[#DDD6CB] bg-[#FFFDFC]'
                          : 'border-[#E8CDA9] bg-[#FAF6EE]/80'
                      }`}
                    >
                      {/* Section Header: Title, Order, Visibility Toggle, Reorder, Delete */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3">
                        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                          <span className="rounded-md bg-[#F2EEE7] border border-[#DDD6CB] px-2 py-0.5 text-[10px] font-bold text-[#514A41]">
                            #{idx + 1}
                          </span>

                          {isCustom ? (
                            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                              <span className="rounded-md bg-[#FBF6EF] border border-[#E8CDA9] px-2 py-0.5 text-[10px] font-bold uppercase text-[#915C27] shrink-0">
                                Custom
                              </span>
                              <input
                                type="text"
                                value={sec.title}
                                onChange={(e) =>
                                  updatePackageSection(sec.id, { title: e.target.value })
                                }
                                placeholder="Section title (e.g., Romantic Experiences)"
                                aria-label="Custom section title"
                                className="flex-1 min-w-[160px] rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-xs font-bold text-[#29271F]"
                              />
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#29271F]">
                                {sec.title} ({itemCount})
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <VisibilityToggle
                            visible={sec.visible}
                            onChange={(next) => updatePackageSection(sec.id, { visible: next })}
                            ariaLabel={`${sec.title || 'Custom section'} visibility`}
                          />

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePackageSection(idx, -1)}
                            title="Move section up"
                            aria-label="Move section up"
                            className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 text-[#514A41] hover:bg-[#FAF8F4] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === packageSections.length - 1}
                            onClick={() => movePackageSection(idx, 1)}
                            title="Move section down"
                            aria-label="Move section down"
                            className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 text-[#514A41] hover:bg-[#FAF8F4] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>

                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteSectionId(sec.id)}
                              title="Delete custom section"
                              aria-label="Delete custom section"
                              className="rounded-lg border border-[#F4E7D5] bg-[#FCF0ED] p-1.5 text-[#A33E32] hover:bg-[#F9DFD9]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {!sec.visible && (
                        <p className="text-[11px] font-medium text-[#82520F]">
                          Hidden from the public package page — content remains saved and editable here.
                        </p>
                      )}

                      {/* Section Body */}
                      {isAccommodation ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-[#746B60]">
                              Configured properties, room categories, and stay durations.
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setAccommodation((prev) => [
                                  ...prev,
                                  {
                                    id: makeId('stay'),
                                    name: '',
                                    category: 'Comfort',
                                    nights: 2,
                                    room: 'Deluxe Room',
                                  },
                                ])
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-[#647332] px-3 py-1.5 text-[11px] font-semibold text-[#FFFDFC] hover:bg-[#505C28]"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Add Stay</span>
                            </button>
                          </div>

                          {accommodation.length === 0 ? (
                            <p className="text-[11px] text-[#746B60] italic">
                              No stays added yet. Click &ldquo;Add Stay&rdquo; to list hotels or resorts.
                            </p>
                          ) : (
                            accommodation.map((stay, stayIdx) => (
                              <div
                                key={stay.id}
                                className="grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3"
                              >
                                <input
                                  type="text"
                                  placeholder="Hotel / Resort name"
                                  value={stay.name}
                                  onChange={(e) =>
                                    setAccommodation((prev) =>
                                      prev.map((s, i) =>
                                        i === stayIdx ? { ...s, name: e.target.value } : s,
                                      ),
                                    )
                                  }
                                  className="rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="text"
                                  placeholder="Category (e.g., Boutique)"
                                  value={stay.category}
                                  onChange={(e) =>
                                    setAccommodation((prev) =>
                                      prev.map((s, i) =>
                                        i === stayIdx ? { ...s, category: e.target.value } : s,
                                      ),
                                    )
                                  }
                                  className="rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="text"
                                  placeholder="Room type"
                                  value={stay.room}
                                  onChange={(e) =>
                                    setAccommodation((prev) =>
                                      prev.map((s, i) =>
                                        i === stayIdx ? { ...s, room: e.target.value } : s,
                                      ),
                                    )
                                  }
                                  className="rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
                                />
                                <div className="flex items-center gap-2">
                                  <input
                                    type="number"
                                    min={1}
                                    value={stay.nights}
                                    onChange={(e) =>
                                      setAccommodation((prev) =>
                                        prev.map((s, i) =>
                                          i === stayIdx
                                            ? { ...s, nights: parseInt(e.target.value) || 1 }
                                            : s,
                                        ),
                                      )
                                    }
                                    className="w-20 rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
                                  />
                                  <span className="text-[11px] text-[#746B60]">Nights</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAccommodation((prev) =>
                                        prev.filter((_, i) => i !== stayIdx),
                                      )
                                    }
                                    className="ml-auto rounded p-1 text-[#A33E32] hover:bg-[#FCF0ED]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-[#746B60]">
                              Section points ({sec.points.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => addSectionPoint(sec.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F4] border border-[#DDD6CB] px-2.5 py-1 text-[11px] font-semibold text-[#915C27] hover:bg-[#FBF6EF]"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Add Point</span>
                            </button>
                          </div>

                          {sec.points.length === 0 ? (
                            <p className="text-[11px] text-[#746B60] italic">
                              No points added yet. Click &ldquo;Add Point&rdquo; to add items to this section.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {sec.points.map((entry, ptIdx) => (
                                <div key={entry.id} className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={entry.text}
                                    onChange={(e) =>
                                      updateSectionPoint(sec.id, ptIdx, e.target.value)
                                    }
                                    placeholder={getPlaceholderForSection(sec.sectionType)}
                                    className="flex-1 rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#29271F]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removeSectionPoint(sec.id, ptIdx)}
                                    title="Remove point"
                                    aria-label="Remove point"
                                    className="rounded-lg p-1.5 text-[#A33E32] hover:bg-[#FCF0ED]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>

            {/* 5. Publishing */}
            <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                  Publishing Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PublishingStatus)}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold"
                >
                  <option value="DRAFT">Draft (Hidden from public)</option>
                  <option value="PUBLISHED">Published (Live on public website)</option>
                  <option value="ARCHIVED">Archived (Retired)</option>
                </select>
              </div>
              <div className="flex flex-col justify-end pb-1">
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-[#8E8476] accent-[#915C27]"
                  />
                  <span>Mark as Featured Package</span>
                </label>
                <p className="mt-1 pl-6 text-[11px] text-[#746B60]">
                  Appears first in &ldquo;Journeys Worth Discovering&rdquo; on the Home Page with a Featured badge.
                </p>
              </div>
            </section>
          </div>
        ) : (
          /* Embedded Itinerary Days Builder */
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <div>
                <h4 className="text-sm font-bold text-[#29271F] font-display">
                  Package Itinerary Schedule ({itinerary.length} Days)
                </h4>
                <p className="text-[11px] text-[#746B60]">
                  Add, edit, and reorder daily activities, meals, transfers, and overnight stays.
                </p>
              </div>
              <button
                type="button"
                onClick={addDay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#647332] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Day</span>
              </button>
            </div>

            {itinerary.map((day, idx) => (
              <div
                key={day.id}
                className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-2.5">
                  <span className="rounded-md bg-[#915C27] px-2.5 py-1 text-[11px] font-bold text-[#FFFDFC]">
                    Day {String(day.day).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveDay(idx, -1)}
                      className="rounded border border-[#DDD6CB] bg-[#FFFDFC] p-1 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === itinerary.length - 1}
                      onClick={() => moveDay(idx, 1)}
                      className="rounded border border-[#DDD6CB] bg-[#FFFDFC] p-1 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDay(day.id)}
                      className="rounded border border-[#F4E7D5] bg-[#FCF0ED] p-1 text-[#A33E32]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Day title"
                    value={day.title}
                    onChange={(e) => updateDay(day.id, { title: e.target.value })}
                    className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Location (e.g., Munnar)"
                    value={day.location}
                    onChange={(e) => updateDay(day.id, { location: e.target.value })}
                    className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Transfer (optional)"
                    value={day.transfer || ''}
                    onChange={(e) => updateDay(day.id, { transfer: e.target.value || null })}
                    className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Overnight accommodation (optional)"
                    value={day.accommodation || ''}
                    onChange={(e) => updateDay(day.id, { accommodation: e.target.value || null })}
                    className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs"
                  />
                </div>

                <RichTextEditor
                  compact
                  placeholder="Day description..."
                  value={day.description}
                  onChange={(html) => updateDay(day.id, { description: html })}
                  ariaLabel={`Day ${day.day} description`}
                />

                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-bold uppercase text-[#514A41]">Meals:</span>
                  {MEAL_OPTIONS.map((m) => (
                    <label key={m} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={day.meals.includes(m)}
                        onChange={() => toggleDayMeal(day.id, m)}
                        className="h-3.5 w-3.5 accent-[#647332]"
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </form>

      <ConfirmationDialog
        isOpen={Boolean(pendingDeleteSectionId)}
        onClose={() => setPendingDeleteSectionId(null)}
        onConfirm={confirmRemoveCustomSection}
        title="Delete Custom Section"
        message={`Are you sure you want to delete "${
          packageSections.find((s) => s.id === pendingDeleteSectionId)?.title || 'this custom section'
        }"? All points inside this section will be removed when you save.`}
        confirmLabel="Delete Section"
        variant="danger"
      />
    </Drawer>
  )
}
