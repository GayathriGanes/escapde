import React, { useEffect, useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Package as PackageIcon,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Tag as TagIcon,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  ApiError,
  mediaApi,
  type ApiDestination,
  type ApiLinkedPackage,
  type ApiMedia,
  type ApiPageSection,
  type DestinationFormPayload,
  type DestinationType,
  type PublishingStatus,
} from '../../lib/api'
import { Drawer } from '../ui/Drawer'
import { RichTextEditor } from '../ui/RichTextEditor'
import { sanitizeRichText, stripHtmlToPlainText } from '../../lib/richText'
import { DestinationPageBuilder } from './DestinationPageBuilder'
import { VisibilityToggle } from './VisibilityToggle'
import {
  COMMON_COUNTRIES,
  DESTINATION_TYPE_OPTIONS,
  SUGGESTED_TAGS,
  slugifyName,
} from './helpers'

interface DestinationFormModalProps {
  isOpen: boolean
  onClose: () => void
  mode: 'create' | 'edit'
  initialTab?: 'settings' | 'builder'
  initialDestination?: ApiDestination | null
  allMedia: ApiMedia[]
  onMediaUploaded: (media: ApiMedia) => void
  allPackages: ApiLinkedPackage[]
  availableCountries: string[]
  onSave: (payload: DestinationFormPayload, existingId?: string) => Promise<void>
}

export const DestinationFormModal: React.FC<DestinationFormModalProps> = ({
  isOpen,
  onClose,
  mode,
  initialTab = 'settings',
  initialDestination,
  allMedia,
  onMediaUploaded,
  allPackages,
  availableCountries,
  onSave,
}) => {
  const [editorTab, setEditorTab] = useState<'settings' | 'builder'>(initialTab)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [countryOrRegion, setCountryOrRegion] = useState('')
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false)
  const [type, setType] = useState<DestinationType>('domestic')

  const [description, setDescription] = useState('')
  const [shortSummary, setShortSummary] = useState('')
  const [bestTime, setBestTime] = useState('')
  const [showBestTime, setShowBestTime] = useState(true)
  const [recommendedDuration, setRecommendedDuration] = useState('')
  const [showRecommendedDuration, setShowRecommendedDuration] = useState(true)

  const [heroImageId, setHeroImageId] = useState<string | null>(null)
  const [galleryIds, setGalleryIds] = useState<string[]>([])
  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false)
  const [uploadingTarget, setUploadingTarget] = useState<'cover' | 'gallery' | null>(null)

  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [showTags, setShowTags] = useState(true)

  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([])
  const [packageSearch, setPackageSearch] = useState('')

  const [status, setStatus] = useState<PublishingStatus>('DRAFT')
  const [addToHomePage, setAddToHomePage] = useState(false)
  const [pageSections, setPageSections] = useState<ApiPageSection[]>([])

  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setEditorTab(initialTab)
    setFormError(null)
    setPackageSearch('')
    setTagInput('')
    setCountryDropdownOpen(false)
    setCoverPickerOpen(false)
    setGalleryPickerOpen(false)

    if (mode === 'edit' && initialDestination) {
      setName(initialDestination.name)
      setSlug(initialDestination.slug)
      setSlugTouched(true)
      setCountryOrRegion(initialDestination.countryOrRegion)
      setType(initialDestination.type)
      setDescription(initialDestination.introduction || initialDestination.shortDescription || '')
      setShortSummary(initialDestination.shortDescription || '')
      setBestTime(initialDestination.bestTime || '')
      setShowBestTime(initialDestination.showBestTime)
      setRecommendedDuration(initialDestination.recommendedDuration || '')
      setShowRecommendedDuration(initialDestination.showRecommendedDuration !== false)
      setHeroImageId(initialDestination.heroImageId || null)
      setGalleryIds(initialDestination.gallery.map((g) => g.mediaId))
      setTags(initialDestination.tags || [])
      setShowTags(initialDestination.showTags)
      setSelectedPackageIds(initialDestination.packages.map((p) => p.id))
      setStatus(initialDestination.status)
      setAddToHomePage(initialDestination.addToHomePage)
      setPageSections(initialDestination.pageSections || [])
    } else {
      setName('')
      setSlug('')
      setSlugTouched(false)
      setCountryOrRegion('')
      setType('domestic')
      setDescription('')
      setShortSummary('')
      setBestTime('')
      setShowBestTime(true)
      setRecommendedDuration('')
      setShowRecommendedDuration(true)
      setHeroImageId(null)
      setGalleryIds([])
      setTags([])
      setShowTags(true)
      setSelectedPackageIds([])
      setStatus('DRAFT')
      setAddToHomePage(false)
      setPageSections([])
    }
  }, [isOpen, mode, initialDestination, initialTab])

  const mergedCountries = useMemo(() => {
    const all = Array.from(new Set([...availableCountries, ...COMMON_COUNTRIES])).sort((a, b) =>
      a.localeCompare(b),
    )
    if (!countryOrRegion.trim()) return all
    const q = countryOrRegion.toLowerCase()
    return all.filter((c) => c.toLowerCase().includes(q))
  }, [availableCountries, countryOrRegion])

  const mediaMap = useMemo(() => new Map(allMedia.map((m) => [m.id, m])), [allMedia])
  const selectedCover = heroImageId ? mediaMap.get(heroImageId) || null : null

  const filteredPackages = useMemo(() => {
    const q = packageSearch.trim().toLowerCase()
    if (!q) return allPackages
    return allPackages.filter(
      (pkg) =>
        pkg.title.toLowerCase().includes(q) ||
        pkg.identifier.toLowerCase().includes(q) ||
        (pkg.destinationName || '').toLowerCase().includes(q),
    )
  }, [allPackages, packageSearch])

  const handleNameChange = (val: string) => {
    setName(val)
    if (!slugTouched) {
      setSlug(slugifyName(val))
    }
  }

  const handleAddTag = (raw: string) => {
    const cleaned = raw.trim()
    if (!cleaned) return
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTags((prev) => [...prev, cleaned])
    }
    setTagInput('')
  }

  const handleRemoveTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target))
  }

  const handleToggleGalleryMedia = (mediaId: string) => {
    setGalleryIds((prev) =>
      prev.includes(mediaId) ? prev.filter((id) => id !== mediaId) : [...prev, mediaId],
    )
  }

  const handleTogglePackage = (pkgId: string) => {
    setSelectedPackageIds((prev) =>
      prev.includes(pkgId) ? prev.filter((id) => id !== pkgId) : [...prev, pkgId],
    )
  }

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'cover' | 'gallery',
  ) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploadingTarget(target)
    setFormError(null)
    try {
      const { media } = await mediaApi.uploadFile(file, name ? `${name} travel view` : undefined)
      onMediaUploaded(media)
      if (target === 'cover') {
        setHeroImageId(media.id)
      } else {
        setGalleryIds((prev) => (prev.includes(media.id) ? prev : [...prev, media.id]))
      }
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to upload image file.')
    } finally {
      setUploadingTarget(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (name.trim().length < 2) {
      setFormError('Destination Name / Title is required (at least 2 characters).')
      return
    }
    const cleanSlug = slugifyName(slug)
    if (!cleanSlug) {
      setFormError('A valid URL slug is required (lowercase letters, numbers, and hyphens).')
      return
    }
    if (countryOrRegion.trim().length < 2) {
      setFormError('Country is required.')
      return
    }

    const invalidSection = pageSections.find((s) => !s.title.trim())
    if (invalidSection) {
      setEditorTab('builder')
      setFormError('Every section in the Page Builder must have a Section Title.')
      return
    }

    const sanitizedDesc = sanitizeRichText(description)
    const plainDesc = stripHtmlToPlainText(sanitizedDesc)
    const computedShort =
      shortSummary.trim() ||
      (plainDesc.length > 180 ? `${plainDesc.slice(0, 177)}...` : plainDesc)

    setIsSaving(true)
    try {
      await onSave(
        {
          name: name.trim(),
          slug: cleanSlug,
          countryOrRegion: countryOrRegion.trim(),
          type,
          shortDescription: computedShort || null,
          introduction: sanitizedDesc || null,
          heroImageId: heroImageId || null,
          gallery: galleryIds.map((id) => ({ image: id })),
          bestTime: bestTime.trim() || null,
          showBestTime,
          recommendedDuration: recommendedDuration.trim() || null,
          showRecommendedDuration,
          status,
          tags,
          showTags,
          addToHomePage,
          packageIds: selectedPackageIds,
          pageSections: pageSections.map((sec, idx) => ({
            id: sec.id,
            sectionType: sec.sectionType,
            title: sec.title,
            subtitle: sec.subtitle,
            showSubtitle: sec.showSubtitle,
            description: sec.description,
            imageId: sec.imageId,
            layout: sec.layout,
            visible: sec.visible,
            order: idx + 1,
            items: sec.items.map((it) => ({
              id: it.id,
              title: it.title,
              description: it.description,
              imageId: it.imageId,
              location: it.location,
              websiteUrl: it.websiteUrl,
              category: it.category,
              startDate: it.startDate,
              endDate: it.endDate,
              timing: it.timing,
              visible: it.visible,
              fieldVisibility: it.fieldVisibility,
              customFields: it.customFields,
            })),
          })),
        },
        initialDestination?.id,
      )
      onClose()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save destination.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Add New Destination' : `Edit Destination: ${initialDestination?.name}`}
      subtitle={
        mode === 'create'
          ? 'Configure destination settings and design custom page sections in the Flexible Page Builder.'
          : `Destination ID: ${initialDestination?.id}`
      }
      maxWidth="5xl"
      footer={
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-5 py-2.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="destination-editor-form"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-5 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isSaving
                ? 'Saving to PostgreSQL...'
                : mode === 'create'
                  ? 'Save Destination'
                  : 'Save Changes'}
            </span>
          </button>
        </div>
      }
    >
      <form id="destination-editor-form" onSubmit={handleSubmit} className="space-y-6 text-xs text-[#29271F]">
        {/* Editor Mode Tabs: Settings vs Flexible Page Builder */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E8E2D8] pb-3">
          <button
            type="button"
            onClick={() => setEditorTab('settings')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              editorTab === 'settings'
                ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                : 'border border-[#DDD6CB] bg-[#FAF8F4] text-[#514A41] hover:bg-[#F2EEE7]'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Destination Settings & Metadata</span>
          </button>

          <button
            type="button"
            onClick={() => setEditorTab('builder')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              editorTab === 'builder'
                ? 'bg-[#647332] text-[#FFFDFC] shadow-xs'
                : 'border border-[#DDD6CB] bg-[#FAF8F4] text-[#514A41] hover:bg-[#F2EEE7]'
            }`}
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            <span>Flexible Page Builder ({pageSections.length} Sections)</span>
          </button>
        </div>

        {formError && (
          <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-4 py-3 text-xs font-medium text-[#A33E32]">
            {formError}
          </div>
        )}

        {editorTab === 'builder' ? (
          <DestinationPageBuilder
            sections={pageSections}
            onChange={setPageSections}
            allMedia={allMedia}
            onMediaUploaded={onMediaUploaded}
            destinationName={name}
          />
        ) : (
          <div className="space-y-6">

        {/* 1. Basic Information */}
        <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
              1
            </span>
            <h4 className="text-sm font-bold text-[#29271F] font-display">Basic Information</h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1.5">
                Name / Title <span className="text-[#A33E32]">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g., Amalfi Coast, Kashmir, Swiss Alps"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F] placeholder:text-[#8E8476]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                  Slug <span className="text-[#A33E32]">*</span>
                </label>
                {!slugTouched && mode === 'create' && (
                  <span className="text-[10px] text-[#746B60]">Auto-generated from name</span>
                )}
              </div>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))
                }}
                placeholder="amalfi-coast"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 font-mono text-xs text-[#29271F] placeholder:text-[#8E8476]"
              />
            </div>

            {/* Country Searchable Selector */}
            <div className="relative">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1.5">
                Country <span className="text-[#A33E32]">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={countryOrRegion}
                  onFocus={() => setCountryDropdownOpen(true)}
                  onChange={(e) => {
                    setCountryOrRegion(e.target.value)
                    setCountryDropdownOpen(true)
                  }}
                  placeholder="Search or enter country..."
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2 pl-3 pr-9 text-xs text-[#29271F] placeholder:text-[#8E8476]"
                />
                <button
                  type="button"
                  onClick={() => setCountryDropdownOpen(!countryDropdownOpen)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#746B60]"
                  aria-label="Toggle country list"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              {countryDropdownOpen && (
                <div className="absolute z-30 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-lg py-1">
                  {mergedCountries.length > 0 ? (
                    mergedCountries.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setCountryOrRegion(c)
                          setCountryDropdownOpen(false)
                        }}
                        className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-[#FAF8F4] ${
                          countryOrRegion === c ? 'bg-[#FBF6EF] font-semibold text-[#915C27]' : 'text-[#29271F]'
                        }`}
                      >
                        <span>{c}</span>
                        {countryOrRegion === c && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-[11px] text-[#746B60]">
                      Press Enter or continue using "{countryOrRegion}"
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Destination Type */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1.5">
                Destination Type <span className="text-[#A33E32]">*</span>
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DestinationType)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F]"
              >
                {DESTINATION_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* 2. Destination Details */}
        <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
              2
            </span>
            <h4 className="text-sm font-bold text-[#29271F] font-display">Destination Details</h4>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1.5">
              Description (Optional)
            </label>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Write a rich overview of the destination, landscapes, experiences, and travel rhythm..."
              ariaLabel="Destination description"
            />
            {mode === 'edit' && shortSummary && (
              <div className="mt-2">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#746B60] mb-1">
                  Card Summary (shown on listing cards)
                </label>
                <input
                  type="text"
                  value={shortSummary}
                  onChange={(e) => setShortSummary(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs text-[#514A41]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                  Best Time to Visit (Optional)
                </label>
                <VisibilityToggle
                  visible={showBestTime}
                  ariaLabel="Best Time to Visit visibility"
                  onChange={setShowBestTime}
                />
              </div>
              <input
                type="text"
                value={bestTime}
                onChange={(e) => setBestTime(e.target.value)}
                placeholder="e.g., October to March for cool weather and clear skies"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs text-[#29271F] placeholder:text-[#8E8476]"
              />
            </div>

            <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                  Recommended Duration (Optional)
                </label>
                <VisibilityToggle
                  visible={showRecommendedDuration}
                  ariaLabel="Recommended Duration visibility"
                  onChange={setShowRecommendedDuration}
                />
              </div>
              <input
                type="text"
                value={recommendedDuration}
                onChange={(e) => setRecommendedDuration(e.target.value)}
                placeholder="e.g., 5–7 days"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs text-[#29271F] placeholder:text-[#8E8476]"
              />
            </div>
          </div>
        </section>

        {/* 3. Images and Gallery */}
        <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
              3
            </span>
            <h4 className="text-sm font-bold text-[#29271F] font-display">Images & Gallery</h4>
          </div>

          {/* Cover Image */}
          <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                  Main Cover Image (Optional)
                </p>
                <p className="text-[11px] text-[#746B60]">Used as card thumbnail and hero banner.</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors">
                  <Upload className="h-3.5 w-3.5 text-[#915C27]" />
                  <span>{uploadingTarget === 'cover' ? 'Uploading...' : 'Upload New'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingTarget !== null}
                    onChange={(e) => handleUploadImage(e, 'cover')}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setCoverPickerOpen(!coverPickerOpen)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{coverPickerOpen ? 'Hide Library' : 'Choose from Media'}</span>
                </button>
              </div>
            </div>

            {selectedCover ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedCover.url}
                    alt={selectedCover.alt}
                    className="h-14 w-20 rounded-lg object-cover border border-[#DDD6CB] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#29271F] truncate">{selectedCover.filename}</p>
                    <p className="text-[11px] text-[#746B60] truncate">{selectedCover.alt}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHeroImageId(null)}
                  className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 text-[#A33E32] hover:bg-[#FCF0ED]"
                  title="Clear cover image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[#746B60] italic">No cover image selected.</p>
            )}

            {coverPickerOpen && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#E8E2D8]">
                {allMedia.map((m) => {
                  const active = heroImageId === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setHeroImageId(m.id)
                        setCoverPickerOpen(false)
                      }}
                      className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
                        active
                          ? 'border-[#915C27] ring-2 ring-[#915C27]/40'
                          : 'border-[#DDD6CB] hover:border-[#8E8476]'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-[#F2EEE7]">
                        <img src={m.url} alt={m.alt} className="h-full w-full object-cover" />
                      </div>
                      <p className="truncate bg-[#FFFDFC] px-2 py-1 text-[10px] font-medium text-[#29271F]">
                        {m.filename}
                      </p>
                      {active && (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-[#915C27] p-0.5 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Gallery */}
          <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                  Gallery Images ({galleryIds.length})
                </p>
                <p className="text-[11px] text-[#746B60]">
                  Select multiple images to showcase on the destination page.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors">
                  <Upload className="h-3.5 w-3.5 text-[#915C27]" />
                  <span>{uploadingTarget === 'gallery' ? 'Uploading...' : 'Upload to Gallery'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingTarget !== null}
                    onChange={(e) => handleUploadImage(e, 'gallery')}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setGalleryPickerOpen(!galleryPickerOpen)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#647332] bg-[#F6F8EF] px-3 py-1.5 text-xs font-semibold text-[#505C28] hover:bg-[#EAF0D8] transition-colors"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{galleryPickerOpen ? 'Hide Selector' : 'Select Gallery Images'}</span>
                </button>
              </div>
            </div>

            {galleryIds.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {galleryIds.map((gid) => {
                  const media = mediaMap.get(gid)
                  if (!media) return null
                  return (
                    <div
                      key={gid}
                      className="relative group w-24 overflow-hidden rounded-xl border border-[#DDD6CB] bg-[#FAF8F4]"
                    >
                      <div className="aspect-[4/3]">
                        <img src={media.url} alt={media.alt} className="h-full w-full object-cover" />
                      </div>
                      <p className="truncate px-1.5 py-1 text-[10px] text-[#514A41]">
                        {media.filename}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleGalleryMedia(gid)}
                        className="absolute right-1 top-1 rounded-full bg-[#29271F]/75 p-1 text-white hover:bg-[#A33E32]"
                        title="Remove from gallery"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {galleryPickerOpen && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#E8E2D8]">
                {allMedia.map((m) => {
                  const selected = galleryIds.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleToggleGalleryMedia(m.id)}
                      className={`group relative overflow-hidden rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#647332] ring-2 ring-[#647332]/40'
                          : 'border-[#DDD6CB] hover:border-[#8E8476]'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-[#F2EEE7]">
                        <img src={m.url} alt={m.alt} className="h-full w-full object-cover" />
                      </div>
                      <p className="truncate bg-[#FFFDFC] px-2 py-1 text-[10px] font-medium text-[#29271F]">
                        {m.filename}
                      </p>
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-[#647332] p-0.5 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* 4. Tags and Visibility */}
        <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
                4
              </span>
              <h4 className="text-sm font-bold text-[#29271F] font-display">Tags & Visibility</h4>
            </div>

            <VisibilityToggle
              size="sm"
              visible={showTags}
              ariaLabel="Tags visibility"
              onChange={setShowTags}
            />
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <TagIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag(tagInput)
                  }
                }}
                placeholder="Type a tag (e.g., Honeymoon, Alpine) and press Add..."
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2 pl-9 pr-3 text-xs text-[#29271F]"
              />
            </div>
            <button
              type="button"
              onClick={() => handleAddTag(tagInput)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#647332] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Tag</span>
            </button>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8CDA9] bg-[#FBF6EF] px-3 py-1 text-xs font-semibold text-[#915C27]"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="rounded-full p-0.5 hover:bg-[#E8CDA9]/50"
                    aria-label={`Remove tag ${tag}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#746B60] mb-1.5">
              Quick-Pick Travel Tags
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_TAGS.filter(
                (st) => !tags.some((t) => t.toLowerCase() === st.toLowerCase()),
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleAddTag(st)}
                  className="rounded-full border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] text-[#514A41] hover:border-[#915C27] hover:text-[#915C27] transition-colors"
                >
                  + {st}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Package Associations */}
        <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
                5
              </span>
              <h4 className="text-sm font-bold text-[#29271F] font-display">
                Package Associations ({selectedPackageIds.length} Selected)
              </h4>
            </div>
            <span className="text-[11px] text-[#746B60]">
              Link existing travel packages or uncheck to unlink.
            </span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
            <input
              type="text"
              value={packageSearch}
              onChange={(e) => setPackageSearch(e.target.value)}
              placeholder="Search existing packages by name or code..."
              className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] py-2 pl-9 pr-3 text-xs text-[#29271F]"
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
            {filteredPackages.length > 0 ? (
              filteredPackages.map((pkg) => {
                const checked = selectedPackageIds.includes(pkg.id)
                const linkedElsewhere =
                  pkg.destinationId && pkg.destinationId !== initialDestination?.id

                return (
                  <label
                    key={pkg.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#915C27] bg-[#FBF6EF]'
                        : 'border-[#DDD6CB] bg-[#FFFDFC] hover:bg-[#F2EEE7]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleTogglePackage(pkg.id)}
                        className="h-4 w-4 rounded border-[#8E8476] accent-[#915C27]"
                      />
                      <PackageIcon className="h-4 w-4 text-[#915C27] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#29271F] truncate">{pkg.title}</p>
                        <p className="text-[11px] text-[#746B60]">
                          {pkg.identifier} · {pkg.days}D/{pkg.nights}N ·{' '}
                          {pkg.startingPrice > 0
                            ? `₹${pkg.startingPrice.toLocaleString('en-IN')}`
                            : 'On Request'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {linkedElsewhere && (
                        <span className="inline-block rounded-md bg-[#FAF3E4] border border-[#E8CDA9] px-2 py-0.5 text-[10px] font-medium text-[#82520F]">
                          {checked ? `Moves from ${pkg.destinationName}` : `Linked: ${pkg.destinationName}`}
                        </span>
                      )}
                      {!linkedElsewhere && pkg.destinationId === initialDestination?.id && (
                        <span className="inline-block rounded-md bg-[#F6F8EF] border border-[#D4DFB1] px-2 py-0.5 text-[10px] font-semibold text-[#505C28]">
                          {checked ? 'Linked' : 'Will Unlink'}
                        </span>
                      )}
                      {!pkg.destinationId && (
                        <span className="inline-block rounded-md bg-[#F2EEE7] border border-[#DDD6CB] px-2 py-0.5 text-[10px] text-[#746B60]">
                          Unassigned
                        </span>
                      )}
                    </div>
                  </label>
                )
              })
            ) : (
              <p className="py-4 text-center text-xs text-[#746B60]">
                No packages match your filter.
              </p>
            )}
          </div>
        </section>

        {/* 6. Publishing and Homepage Settings */}
        <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-2.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
              6
            </span>
            <h4 className="text-sm font-bold text-[#29271F] font-display">
              Publishing & Homepage Settings
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                Publishing Status <span className="text-[#A33E32]">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PublishingStatus)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#29271F]"
              >
                <option value="DRAFT">Draft (Hidden from public website)</option>
                <option value="PUBLISHED">Published (Live on public website)</option>
                <option value="ARCHIVED">Archived (Retired from public website)</option>
              </select>
              <p className="text-[11px] text-[#746B60]">
                Only Published destinations are displayed publicly.
              </p>
            </div>

            <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addToHomePage}
                  onChange={(e) => setAddToHomePage(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#8E8476] accent-[#915C27]"
                />
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#29271F]">
                    <Home className="h-3.5 w-3.5 text-[#915C27]" />
                    Add to Home Page
                  </span>
                  <p className="mt-1 text-[11px] text-[#746B60] leading-relaxed">
                    Select this destination for homepage display. Synchronized with the Home Page
                    Destinations tab. Only published destinations appear on the public homepage.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* System Audit Metadata (Edit mode only) */}
          {mode === 'edit' && initialDestination && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3.5 text-[11px]">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#746B60]">
                  Created At
                </span>
                <p className="mt-0.5 font-medium text-[#29271F]">
                  {new Date(initialDestination.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#746B60]">
                  Updated At
                </span>
                <p className="mt-0.5 font-medium text-[#29271F]">
                  {new Date(initialDestination.updatedAt).toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#746B60]">
                  Created By
                </span>
                <p className="mt-0.5 font-medium text-[#29271F] truncate">
                  {initialDestination.createdBy?.name ||
                    initialDestination.createdBy?.email ||
                    'System Seed'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#746B60]">
                  Updated By
                </span>
                <p className="mt-0.5 font-medium text-[#29271F] truncate">
                  {initialDestination.updatedBy?.name ||
                    initialDestination.updatedBy?.email ||
                    'System Seed'}
                </p>
              </div>
            </div>
          )}
        </section>
          </div>
        )}
      </form>
    </Drawer>
  )
}
