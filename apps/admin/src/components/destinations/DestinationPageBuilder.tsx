import React, { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Compass,
  GripVertical,
  Image as ImageIcon,
  Layers,
  MapPin,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react'
import {
  ApiError,
  mediaApi,
  type ApiMedia,
  type ApiPageSection,
  type ApiSectionCustomField,
  type ApiSectionItem,
  type ApiSectionItemFieldVisibility,
  type DestinationSectionLayout,
  type DestinationSectionType,
} from '../../lib/api'
import { VisibilityToggle } from './VisibilityToggle'

interface DestinationPageBuilderProps {
  sections: ApiPageSection[]
  onChange: (sections: ApiPageSection[]) => void
  allMedia: ApiMedia[]
  onMediaUploaded: (media: ApiMedia) => void
  destinationName?: string
}

const SECTION_PRESETS: Array<{
  type: DestinationSectionType
  label: string
  defaultTitle: string
  defaultSubtitle: string
  defaultLayout: DestinationSectionLayout
  icon: React.ComponentType<{ className?: string }>
}> = [
  {
    type: 'attractions',
    label: 'Attractions',
    defaultTitle: 'Attractions & Sightseeing',
    defaultSubtitle: 'Signature sights and memorable stops',
    defaultLayout: 'grid',
    icon: MapPin,
  },
  {
    type: 'accommodation',
    label: 'Hotels & Stays',
    defaultTitle: 'Recommended Stays & Resorts',
    defaultSubtitle: 'Handpicked properties across categories',
    defaultLayout: 'cards',
    icon: BedDouble,
  },
  {
    type: 'festivals',
    label: 'Festivals & Events',
    defaultTitle: 'Festivals & Seasonal Events',
    defaultSubtitle: 'Cultural celebrations and calendar highlights',
    defaultLayout: 'timeline',
    icon: CalendarDays,
  },
  {
    type: 'experiences',
    label: 'Experiences',
    defaultTitle: 'Curated Experiences & Hidden Gems',
    defaultSubtitle: 'Immersive moments beyond the usual route',
    defaultLayout: 'cards',
    icon: Compass,
  },
  {
    type: 'cuisine',
    label: 'Local Cuisine',
    defaultTitle: 'Local Cuisine & Culinary Spots',
    defaultSubtitle: 'Flavours and dining worth savouring',
    defaultLayout: 'grid',
    icon: Utensils,
  },
  {
    type: 'seasonal_guide',
    label: 'Seasonal Guide',
    defaultTitle: 'Seasonal & Weather Guide',
    defaultSubtitle: 'Month-by-month rhythm and conditions',
    defaultLayout: 'editorial',
    icon: Sun,
  },
  {
    type: 'travel_tips',
    label: 'Travel Tips',
    defaultTitle: 'Travel Tips & Practical Advice',
    defaultSubtitle: 'Helpful notes before you travel',
    defaultLayout: 'list',
    icon: Sparkles,
  },
  {
    type: 'custom',
    label: 'Custom Section',
    defaultTitle: 'Custom Section',
    defaultSubtitle: 'Add custom details tailored to this destination',
    defaultLayout: 'grid',
    icon: Layers,
  },
]

const LAYOUT_OPTIONS: Array<{ value: DestinationSectionLayout; label: string }> = [
  { value: 'grid', label: 'Grid' },
  { value: 'cards', label: 'Feature Cards' },
  { value: 'list', label: 'Compact List' },
  { value: 'editorial', label: 'Editorial Split' },
  { value: 'timeline', label: 'Timeline' },
]

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function getFieldLabels(sectionType: DestinationSectionType) {
  switch (sectionType) {
    case 'attractions':
      return {
        itemTitleLabel: 'Attraction Name',
        itemTitlePlaceholder: 'e.g., Grand Palace, Lucerne Old Town',
        categoryLabel: 'Category',
        categoryPlaceholder: 'e.g., Heritage Landmark, Viewpoint',
      }
    case 'accommodation':
      return {
        itemTitleLabel: 'Hotel Name',
        itemTitlePlaceholder: 'e.g., Kumarakom Lake Resort',
        categoryLabel: 'Accommodation Category',
        categoryPlaceholder: 'e.g., Luxury Resort, Boutique Villa, Heritage Stay',
      }
    case 'festivals':
      return {
        itemTitleLabel: 'Event Name',
        itemTitlePlaceholder: 'e.g., Yi Peng Lantern Festival',
        categoryLabel: 'Event Category',
        categoryPlaceholder: 'e.g., Cultural Festival, Music, Harvest',
      }
    case 'cuisine':
      return {
        itemTitleLabel: 'Dish or Dining Name',
        itemTitlePlaceholder: 'e.g., Night Market Street Food Tour',
        categoryLabel: 'Cuisine Category',
        categoryPlaceholder: 'e.g., Street Food, Fine Dining, Cafe',
      }
    case 'experiences':
      return {
        itemTitleLabel: 'Experience Name',
        itemTitlePlaceholder: 'e.g., Private Sunset Longtail Charter',
        categoryLabel: 'Experience Category',
        categoryPlaceholder: 'e.g., Adventure, Wellness, Slow Travel',
      }
    case 'seasonal_guide':
      return {
        itemTitleLabel: 'Season / Month Window',
        itemTitlePlaceholder: 'e.g., November to February (Dry & Cool)',
        categoryLabel: 'Season Category',
        categoryPlaceholder: 'e.g., Peak Season, Shoulder Season, Monsoon',
      }
    case 'travel_tips':
      return {
        itemTitleLabel: 'Tip Title',
        itemTitlePlaceholder: 'e.g., Carry light layers for mountain evenings',
        categoryLabel: 'Tip Category',
        categoryPlaceholder: 'e.g., Transport, Packing, Etiquette',
      }
    case 'custom':
    default:
      return {
        itemTitleLabel: 'Item Title / Name',
        itemTitlePlaceholder: 'e.g., Highlight Title',
        categoryLabel: 'Category',
        categoryPlaceholder: 'e.g., Specialty, Tag',
      }
  }
}

function createEmptyItem(): ApiSectionItem {
  return {
    id: makeId('item'),
    title: '',
    description: '',
    imageId: null,
    image: null,
    location: '',
    websiteUrl: '',
    category: '',
    startDate: '',
    endDate: '',
    timing: '',
    visible: true,
    fieldVisibility: {
      location: true,
      websiteUrl: true,
      category: true,
      startDate: true,
      endDate: true,
      timing: true,
    },
    customFields: [],
  }
}

export const DestinationPageBuilder: React.FC<DestinationPageBuilderProps> = ({
  sections,
  onChange,
  allMedia,
  onMediaUploaded,
  destinationName,
}) => {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({})
  const [mediaPickerKey, setMediaPickerKey] = useState<string | null>(null)
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null)
  const [draggedItemState, setDraggedItemState] = useState<{
    sectionId: string
    itemId: string
  } | null>(null)

  const mediaMap = useMemo(() => new Map(allMedia.map((m) => [m.id, m])), [allMedia])

  const reindexSections = (list: ApiPageSection[]): ApiPageSection[] =>
    list.map((sec, i) => ({ ...sec, order: i + 1 }))

  const addSection = (presetType: DestinationSectionType) => {
    const preset = SECTION_PRESETS.find((p) => p.type === presetType) ?? SECTION_PRESETS[7]
    const nextSection: ApiPageSection = {
      id: makeId('sec'),
      sectionType: preset.type,
      title: preset.defaultTitle,
      subtitle: preset.defaultSubtitle,
      showSubtitle: true,
      description: '',
      imageId: null,
      image: null,
      layout: preset.defaultLayout,
      visible: true,
      order: sections.length + 1,
      items: [createEmptyItem()],
    }
    onChange(reindexSections([...sections, nextSection]))
  }

  const updateSection = (sectionId: string, patch: Partial<ApiPageSection>) => {
    onChange(sections.map((sec) => (sec.id === sectionId ? { ...sec, ...patch } : sec)))
  }

  const removeSection = (sectionId: string) => {
    onChange(reindexSections(sections.filter((sec) => sec.id !== sectionId)))
  }

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= sections.length) return
    const copy = [...sections]
    const [moved] = copy.splice(index, 1)
    copy.splice(target, 0, moved)
    onChange(reindexSections(copy))
  }

  const dropSection = (targetId: string) => {
    if (!draggedSectionId || draggedSectionId === targetId) {
      setDraggedSectionId(null)
      return
    }
    const fromIdx = sections.findIndex((s) => s.id === draggedSectionId)
    const toIdx = sections.findIndex((s) => s.id === targetId)
    setDraggedSectionId(null)
    if (fromIdx === -1 || toIdx === -1) return
    const copy = [...sections]
    const [moved] = copy.splice(fromIdx, 1)
    copy.splice(toIdx, 0, moved)
    onChange(reindexSections(copy))
  }

  const addItem = (sectionId: string) => {
    onChange(
      sections.map((sec) =>
        sec.id === sectionId ? { ...sec, items: [...sec.items, createEmptyItem()] } : sec,
      ),
    )
  }

  const updateItem = (sectionId: string, itemId: string, patch: Partial<ApiSectionItem>) => {
    onChange(
      sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              items: sec.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
            }
          : sec,
      ),
    )
  }

  const updateItemFieldVisibility = (
    sectionId: string,
    itemId: string,
    field: keyof ApiSectionItemFieldVisibility,
    visible: boolean,
  ) => {
    onChange(
      sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              items: sec.items.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      fieldVisibility: {
                        ...it.fieldVisibility,
                        [field]: visible,
                      },
                    }
                  : it,
              ),
            }
          : sec,
      ),
    )
  }

  const removeItem = (sectionId: string, itemId: string) => {
    onChange(
      sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, items: sec.items.filter((it) => it.id !== itemId) }
          : sec,
      ),
    )
  }

  const moveItem = (sectionId: string, index: number, direction: -1 | 1) => {
    onChange(
      sections.map((sec) => {
        if (sec.id !== sectionId) return sec
        const target = index + direction
        if (target < 0 || target >= sec.items.length) return sec
        const copy = [...sec.items]
        const [moved] = copy.splice(index, 1)
        copy.splice(target, 0, moved)
        return { ...sec, items: copy }
      }),
    )
  }

  const dropItem = (sectionId: string, targetItemId: string) => {
    if (
      !draggedItemState ||
      draggedItemState.sectionId !== sectionId ||
      draggedItemState.itemId === targetItemId
    ) {
      setDraggedItemState(null)
      return
    }
    onChange(
      sections.map((sec) => {
        if (sec.id !== sectionId) return sec
        const fromIdx = sec.items.findIndex((i) => i.id === draggedItemState.itemId)
        const toIdx = sec.items.findIndex((i) => i.id === targetItemId)
        if (fromIdx === -1 || toIdx === -1) return sec
        const copy = [...sec.items]
        const [moved] = copy.splice(fromIdx, 1)
        copy.splice(toIdx, 0, moved)
        return { ...sec, items: copy }
      }),
    )
    setDraggedItemState(null)
  }

  const addCustomField = (sectionId: string, itemId: string) => {
    const newField: ApiSectionCustomField = {
      id: makeId('cf'),
      label: '',
      value: '',
      visible: true,
    }
    onChange(
      sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              items: sec.items.map((it) =>
                it.id === itemId
                  ? { ...it, customFields: [...(it.customFields || []), newField] }
                  : it,
              ),
            }
          : sec,
      ),
    )
  }

  const updateCustomField = (
    sectionId: string,
    itemId: string,
    fieldId: string,
    patch: Partial<ApiSectionCustomField>,
  ) => {
    onChange(
      sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              items: sec.items.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      customFields: (it.customFields || []).map((cf) =>
                        cf.id === fieldId ? { ...cf, ...patch } : cf,
                      ),
                    }
                  : it,
              ),
            }
          : sec,
      ),
    )
  }

  const removeCustomField = (sectionId: string, itemId: string, fieldId: string) => {
    onChange(
      sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              items: sec.items.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      customFields: (it.customFields || []).filter((cf) => cf.id !== fieldId),
                    }
                  : it,
              ),
            }
          : sec,
      ),
    )
  }

  const handleUploadSectionOrItemImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    key: string,
    onDone: (media: ApiMedia) => void,
  ) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingKey(key)
    setUploadError(null)
    try {
      const { media } = await mediaApi.uploadFile(
        file,
        destinationName ? `${destinationName} section visual` : undefined,
      )
      onMediaUploaded(media)
      onDone(media)
    } catch (err) {
      setUploadError(err instanceof ApiError ? err.message : 'Failed to upload image.')
    } finally {
      setUploadingKey(null)
    }
  }

  return (
    <div className="space-y-5 text-xs text-[#29271F]">
      {/* Page Builder Guide + Template Buttons */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#29271F] font-display">
              Flexible Destination Page Builder ({sections.length} Section{sections.length === 1 ? '' : 's'})
            </h4>
            <p className="text-[11px] text-[#746B60] mt-0.5">
              Build custom page sections tailored to this destination. Reorder sections or items anytime,
              and control visibility independently at the section and optional-field level.
            </p>
          </div>
          <span className="rounded-lg border border-[#E8CDA9] bg-[#FBF6EF] px-2.5 py-1 text-[10px] font-semibold text-[#915C27]">
            Title/Name, Description & Image display whenever populated
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {SECTION_PRESETS.map((preset) => {
            const Icon = preset.icon
            return (
              <button
                key={preset.type}
                type="button"
                onClick={() => addSection(preset.type)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-[11px] font-semibold text-[#29271F] hover:border-[#915C27] hover:bg-[#FBF6EF] hover:text-[#915C27] transition-colors"
              >
                <Plus className="h-3 w-3 text-[#915C27]" />
                <Icon className="h-3.5 w-3.5 text-[#647332]" />
                <span>{preset.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-4 py-2.5 text-xs text-[#A33E32]">
          {uploadError}
        </div>
      )}

      {/* Sections Stack */}
      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD6CB] bg-[#FFFDFC] p-10 text-center space-y-2">
          <Layers className="mx-auto h-8 w-8 text-[#915C27]" />
          <p className="text-sm font-bold text-[#29271F]">No custom page sections added yet</p>
          <p className="text-xs text-[#746B60] max-w-md mx-auto">
            Click any section template above (Attractions, Hotels & Stays, Festivals & Events, Local Cuisine,
            Seasonal Guide, or Custom Section) to start composing this destination&apos;s page.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section, sIdx) => {
            const isCollapsed = Boolean(collapsedIds[section.id])
            const presetMeta =
              SECTION_PRESETS.find((p) => p.type === section.sectionType) ?? SECTION_PRESETS[7]
            const labels = getFieldLabels(section.sectionType)
            const sectionImage = section.imageId ? mediaMap.get(section.imageId) || section.image || null : null
            const secPickerKey = `sec-${section.id}`

            return (
              <div
                key={section.id}
                draggable
                onDragStart={() => setDraggedSectionId(section.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => dropSection(section.id)}
                onDragEnd={() => setDraggedSectionId(null)}
                className={`rounded-2xl border bg-[#FFFDFC] shadow-xs transition-all overflow-hidden ${
                  draggedSectionId === section.id
                    ? 'border-[#915C27] opacity-60'
                    : section.visible
                      ? 'border-[#DDD6CB]'
                      : 'border-[#E8CDA9] bg-[#FAF8F4]/70'
                }`}
              >
                {/* Section Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E2D8] bg-[#FAF8F4] px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="cursor-grab text-[#8E8476] hover:text-[#29271F]" title="Drag to reorder section">
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedIds((prev) => ({ ...prev, [section.id]: !isCollapsed }))
                      }
                      className="rounded-lg p-1 text-[#514A41] hover:bg-[#E8E2D8]"
                      aria-label={isCollapsed ? 'Expand section' : 'Collapse section'}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#915C27] text-[10px] font-bold text-[#FFFDFC]">
                      {sIdx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#29271F] font-display truncate">
                          {section.title || presetMeta.defaultTitle}
                        </span>
                        <span className="rounded bg-[#EAF0D8] border border-[#D4DFB1] px-2 py-0.5 text-[10px] font-semibold text-[#3C451F]">
                          {presetMeta.label}
                        </span>
                        <span className="text-[11px] text-[#746B60]">
                          {section.items.length} item{section.items.length === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Section Controls: Layout, Section Visibility, Move Up/Down, Remove */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Section layout"
                      value={section.layout}
                      onChange={(e) =>
                        updateSection(section.id, {
                          layout: e.target.value as DestinationSectionLayout,
                        })
                      }
                      className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F]"
                    >
                      {LAYOUT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          Layout: {opt.label}
                        </option>
                      ))}
                    </select>

                    <VisibilityToggle
                      size="sm"
                      visible={section.visible}
                      ariaLabel={`Section visibility for ${section.title || presetMeta.label}`}
                      onChange={(next) => updateSection(section.id, { visible: next })}
                    />

                    <div className="flex items-center rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden">
                      <button
                        type="button"
                        disabled={sIdx === 0}
                        onClick={() => moveSection(sIdx, -1)}
                        className="p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-30"
                        title="Move section up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={sIdx === sections.length - 1}
                        onClick={() => moveSection(sIdx, 1)}
                        className="border-l border-[#DDD6CB] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-30"
                        title="Move section down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeSection(section.id)}
                      className="rounded-lg border border-[#F4E7D5] bg-[#FCF0ED] p-1.5 text-[#A33E32] hover:bg-[#F7DDD7]"
                      title="Remove section"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Section Body */}
                {!isCollapsed && (
                  <div className="p-5 space-y-5">
                    {!section.visible && (
                      <div className="rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3.5 py-2 text-[11px] font-medium text-[#82520F]">
                        This entire section is currently set to <strong>Hide on Website</strong>. All
                        content and field settings below remain saved safely.
                      </div>
                    )}

                    {/* Section Header Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                          Section Title / Name <span className="text-[#A33E32]">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={section.title}
                          onChange={(e) => updateSection(section.id, { title: e.target.value })}
                          placeholder="Section heading displayed on destination page"
                          className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                            Section Subtitle
                          </label>
                          <VisibilityToggle
                            visible={section.showSubtitle}
                            ariaLabel="Section subtitle visibility"
                            onChange={(next) => updateSection(section.id, { showSubtitle: next })}
                          />
                        </div>
                        <input
                          type="text"
                          value={section.subtitle}
                          onChange={(e) => updateSection(section.id, { subtitle: e.target.value })}
                          placeholder="Optional eyebrow / subtitle"
                          className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                          Section Description
                        </label>
                        <textarea
                          rows={2}
                          value={section.description}
                          onChange={(e) =>
                            updateSection(section.id, { description: e.target.value })
                          }
                          placeholder="Introductory copy for this section (always displayed when populated)..."
                          className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
                        />
                      </div>

                      {/* Section Banner Image (No visibility toggle) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                            Section Image (Optional)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-1 text-[10px] font-semibold text-[#29271F] hover:bg-[#F2EEE7]">
                              <Upload className="h-3 w-3 text-[#915C27]" />
                              <span>{uploadingKey === secPickerKey ? 'Uploading...' : 'Upload'}</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadSectionOrItemImage(e, secPickerKey, (m) =>
                                    updateSection(section.id, { imageId: m.id, image: m }),
                                  )
                                }
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setMediaPickerKey(
                                  mediaPickerKey === secPickerKey ? null : secPickerKey,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#915C27] px-2 py-1 text-[10px] font-semibold text-[#FFFDFC]"
                            >
                              <ImageIcon className="h-3 w-3" />
                              <span>Select Media</span>
                            </button>
                          </div>
                        </div>

                        {sectionImage ? (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <img
                                src={sectionImage.url}
                                alt={sectionImage.alt}
                                className="h-10 w-14 rounded-lg object-cover border border-[#DDD6CB] shrink-0"
                              />
                              <span className="truncate text-[11px] font-medium text-[#29271F]">
                                {sectionImage.filename}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(section.id, { imageId: null, image: null })
                              }
                              className="rounded p-1 text-[#A33E32] hover:bg-[#FCF0ED]"
                              title="Remove section image"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2.5 text-[11px] text-[#746B60]">
                            No section banner image selected.
                          </div>
                        )}

                        {mediaPickerKey === secPickerKey && (
                          <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2 max-h-44 overflow-y-auto">
                            {allMedia.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  updateSection(section.id, { imageId: m.id, image: m })
                                  setMediaPickerKey(null)
                                }}
                                className="overflow-hidden rounded-lg border border-[#DDD6CB] hover:border-[#915C27] text-left"
                              >
                                <img
                                  src={m.url}
                                  alt={m.alt}
                                  className="aspect-[4/3] w-full object-cover"
                                />
                                <p className="truncate px-1.5 py-0.5 text-[9px] text-[#29271F]">
                                  {m.filename}
                                </p>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Repeatable Content Items */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                          Section Content Items ({section.items.length})
                        </h5>
                        <button
                          type="button"
                          onClick={() => addItem(section.id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#647332] px-3 py-1.5 text-[11px] font-semibold text-[#FFFDFC] hover:bg-[#505C28]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Item</span>
                        </button>
                      </div>

                      {section.items.map((item, iIdx) => {
                        const itemImage = item.imageId
                          ? mediaMap.get(item.imageId) || item.image || null
                          : null
                        const itemPickerKey = `item-${section.id}-${item.id}`
                        const fv = item.fieldVisibility || {}
                        const isFestival = section.sectionType === 'festivals'
                        const isAttractionOrStay =
                          section.sectionType === 'attractions' ||
                          section.sectionType === 'accommodation'

                        return (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation()
                              setDraggedItemState({ sectionId: section.id, itemId: item.id })
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.stopPropagation()
                              dropItem(section.id, item.id)
                            }}
                            onDragEnd={() => setDraggedItemState(null)}
                            className={`rounded-xl border p-4 space-y-3.5 transition-colors ${
                              item.visible
                                ? 'border-[#DDD6CB] bg-[#FAF8F4]'
                                : 'border-[#E8CDA9] bg-[#FAF3E4]/50'
                            }`}
                          >
                            {/* Item Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-2.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="cursor-grab text-[#8E8476] hover:text-[#29271F]"
                                  title="Drag to reorder item"
                                >
                                  <GripVertical className="h-3.5 w-3.5" />
                                </span>
                                <span className="rounded bg-[#FFFDFC] border border-[#DDD6CB] px-2 py-0.5 text-[10px] font-bold text-[#29271F]">
                                  Item #{iIdx + 1}
                                </span>
                                {item.title && (
                                  <span className="font-semibold text-[#29271F] truncate max-w-xs">
                                    {item.title}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <VisibilityToggle
                                  visible={item.visible}
                                  ariaLabel={`Item visibility for ${item.title || `Item ${iIdx + 1}`}`}
                                  onChange={(next) =>
                                    updateItem(section.id, item.id, { visible: next })
                                  }
                                />
                                <button
                                  type="button"
                                  disabled={iIdx === 0}
                                  onClick={() => moveItem(section.id, iIdx, -1)}
                                  className="rounded border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] disabled:opacity-30"
                                  title="Move item up"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={iIdx === section.items.length - 1}
                                  onClick={() => moveItem(section.id, iIdx, 1)}
                                  className="rounded border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] disabled:opacity-30"
                                  title="Move item down"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeItem(section.id, item.id)}
                                  className="rounded border border-[#F4E7D5] bg-[#FCF0ED] p-1 text-[#A33E32] hover:bg-[#F7DDD7]"
                                  title="Remove item"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            {/* Core Un-toggled Fields: Title/Name, Description, Image */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                                  {labels.itemTitleLabel}
                                </label>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) =>
                                    updateItem(section.id, item.id, { title: e.target.value })
                                  }
                                  placeholder={labels.itemTitlePlaceholder}
                                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F]"
                                />
                              </div>

                              {/* Item Image (No toggle) */}
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                    Image (Optional)
                                  </label>
                                  <div className="flex items-center gap-1.5">
                                    <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-0.5 text-[10px] font-semibold text-[#29271F] hover:bg-[#F2EEE7]">
                                      <Upload className="h-2.5 w-2.5 text-[#915C27]" />
                                      <span>
                                        {uploadingKey === itemPickerKey ? 'Uploading...' : 'Upload'}
                                      </span>
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        className="hidden"
                                        onChange={(e) =>
                                          handleUploadSectionOrItemImage(e, itemPickerKey, (m) =>
                                            updateItem(section.id, item.id, {
                                              imageId: m.id,
                                              image: m,
                                            }),
                                          )
                                        }
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMediaPickerKey(
                                          mediaPickerKey === itemPickerKey ? null : itemPickerKey,
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#915C27] px-2 py-0.5 text-[10px] font-semibold text-[#FFFDFC]"
                                    >
                                      <ImageIcon className="h-2.5 w-2.5" />
                                      <span>Choose</span>
                                    </button>
                                  </div>
                                </div>

                                {itemImage ? (
                                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <img
                                        src={itemImage.url}
                                        alt={itemImage.alt}
                                        className="h-8 w-11 rounded object-cover border border-[#DDD6CB] shrink-0"
                                      />
                                      <span className="truncate text-[11px] text-[#29271F]">
                                        {itemImage.filename}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(section.id, item.id, {
                                          imageId: null,
                                          image: null,
                                        })
                                      }
                                      className="rounded p-0.5 text-[#A33E32] hover:bg-[#FCF0ED]"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-[11px] text-[#746B60]">
                                    No image selected
                                  </div>
                                )}

                                {mediaPickerKey === itemPickerKey && (
                                  <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2 max-h-40 overflow-y-auto">
                                    {allMedia.map((m) => (
                                      <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => {
                                          updateItem(section.id, item.id, {
                                            imageId: m.id,
                                            image: m,
                                          })
                                          setMediaPickerKey(null)
                                        }}
                                        className="overflow-hidden rounded border border-[#DDD6CB] hover:border-[#915C27] text-left"
                                      >
                                        <img
                                          src={m.url}
                                          alt={m.alt}
                                          className="aspect-[4/3] w-full object-cover"
                                        />
                                        <p className="truncate px-1 py-0.5 text-[9px] text-[#29271F]">
                                          {m.filename}
                                        </p>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Item Description (No toggle) */}
                              <div className="md:col-span-2">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#514A41] mb-1">
                                  Description
                                </label>
                                <textarea
                                  rows={2}
                                  value={item.description}
                                  onChange={(e) =>
                                    updateItem(section.id, item.id, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="Detailed description displayed publicly whenever populated..."
                                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
                                />
                              </div>
                            </div>

                            {/* Individual Optional Fields WITH Show on Website / Hide on Website Toggles */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                              {/* Location */}
                              <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                    Location
                                  </label>
                                  <VisibilityToggle
                                    visible={fv.location !== false}
                                    ariaLabel="Location visibility"
                                    onChange={(next) =>
                                      updateItemFieldVisibility(
                                        section.id,
                                        item.id,
                                        'location',
                                        next,
                                      )
                                    }
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={item.location}
                                  onChange={(e) =>
                                    updateItem(section.id, item.id, { location: e.target.value })
                                  }
                                  placeholder="e.g., Chiang Mai, Old Quarter"
                                  className="w-full rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
                                />
                              </div>

                              {/* Category / Accommodation Category / Event Category */}
                              <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                    {labels.categoryLabel}
                                  </label>
                                  <VisibilityToggle
                                    visible={fv.category !== false}
                                    ariaLabel={`${labels.categoryLabel} visibility`}
                                    onChange={(next) =>
                                      updateItemFieldVisibility(
                                        section.id,
                                        item.id,
                                        'category',
                                        next,
                                      )
                                    }
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={item.category}
                                  onChange={(e) =>
                                    updateItem(section.id, item.id, { category: e.target.value })
                                  }
                                  placeholder={labels.categoryPlaceholder}
                                  className="w-full rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
                                />
                              </div>

                              {/* Website URL (for Attractions, Hotels, and general/custom items) */}
                              {!isFestival && (
                                <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                      Website URL
                                    </label>
                                    <VisibilityToggle
                                      visible={fv.websiteUrl !== false}
                                      ariaLabel="Website URL visibility"
                                      onChange={(next) =>
                                        updateItemFieldVisibility(
                                          section.id,
                                          item.id,
                                          'websiteUrl',
                                          next,
                                        )
                                      }
                                    />
                                  </div>
                                  <input
                                    type="url"
                                    value={item.websiteUrl}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, {
                                        websiteUrl: e.target.value,
                                      })
                                    }
                                    placeholder="https://example.com"
                                    className="w-full rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
                                  />
                                </div>
                              )}

                              {/* Festival Start & End Dates */}
                              {isFestival && (
                                <>
                                  <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                        Start Date
                                      </label>
                                      <VisibilityToggle
                                        visible={fv.startDate !== false}
                                        ariaLabel="Start date visibility"
                                        onChange={(next) =>
                                          updateItemFieldVisibility(
                                            section.id,
                                            item.id,
                                            'startDate',
                                            next,
                                          )
                                        }
                                      />
                                    </div>
                                    <input
                                      type="text"
                                      value={item.startDate}
                                      onChange={(e) =>
                                        updateItem(section.id, item.id, {
                                          startDate: e.target.value,
                                        })
                                      }
                                      placeholder="e.g., 14 November or Mid-April"
                                      className="w-full rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
                                    />
                                  </div>

                                  <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                        End Date
                                      </label>
                                      <VisibilityToggle
                                        visible={fv.endDate !== false}
                                        ariaLabel="End date visibility"
                                        onChange={(next) =>
                                          updateItemFieldVisibility(
                                            section.id,
                                            item.id,
                                            'endDate',
                                            next,
                                          )
                                        }
                                      />
                                    </div>
                                    <input
                                      type="text"
                                      value={item.endDate}
                                      onChange={(e) =>
                                        updateItem(section.id, item.id, { endDate: e.target.value })
                                      }
                                      placeholder="e.g., 16 November"
                                      className="w-full rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
                                    />
                                  </div>
                                </>
                              )}

                              {/* Timing / Season Note for general/seasonal/cuisine/experiences/tips/custom */}
                              {!isAttractionOrStay && !isFestival && (
                                <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                      Season / Timing Note
                                    </label>
                                    <VisibilityToggle
                                      visible={fv.timing !== false}
                                      ariaLabel="Season or timing visibility"
                                      onChange={(next) =>
                                        updateItemFieldVisibility(
                                          section.id,
                                          item.id,
                                          'timing',
                                          next,
                                        )
                                      }
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={item.timing}
                                    onChange={(e) =>
                                      updateItem(section.id, item.id, { timing: e.target.value })
                                    }
                                    placeholder="e.g., Best at sunset, Oct–Mar"
                                    className="w-full rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
                                  />
                                </div>
                              )}
                            </div>

                            {/* Custom Section Fields (each with individual Show/Hide toggle) */}
                            <div className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-3 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#514A41]">
                                  Custom Fields ({(item.customFields || []).length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => addCustomField(section.id, item.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 py-1 text-[10px] font-semibold text-[#915C27] hover:bg-[#FBF6EF]"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>Add Custom Field</span>
                                </button>
                              </div>

                              {(item.customFields || []).length > 0 && (
                                <div className="space-y-2">
                                  {(item.customFields || []).map((cf) => (
                                    <div
                                      key={cf.id}
                                      className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-[#E8E2D8] bg-[#FAF8F4] p-2"
                                    >
                                      <input
                                        type="text"
                                        value={cf.label}
                                        onChange={(e) =>
                                          updateCustomField(section.id, item.id, cf.id, {
                                            label: e.target.value,
                                          })
                                        }
                                        placeholder="Field Label (e.g., Entry Fee, Duration)"
                                        className="sm:w-44 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5 text-xs font-semibold text-[#29271F]"
                                      />
                                      <input
                                        type="text"
                                        value={cf.value}
                                        onChange={(e) =>
                                          updateCustomField(section.id, item.id, cf.id, {
                                            value: e.target.value,
                                          })
                                        }
                                        placeholder="Value (e.g., ₹500 per person)"
                                        className="flex-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5 text-xs text-[#29271F]"
                                      />
                                      <div className="flex items-center justify-between sm:justify-end gap-1.5">
                                        <VisibilityToggle
                                          visible={cf.visible}
                                          ariaLabel={`Visibility for custom field ${cf.label || 'unnamed'}`}
                                          onChange={(next) =>
                                            updateCustomField(section.id, item.id, cf.id, {
                                              visible: next,
                                            })
                                          }
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            removeCustomField(section.id, item.id, cf.id)
                                          }
                                          className="rounded p-1 text-[#A33E32] hover:bg-[#FCF0ED]"
                                          title="Remove custom field"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
