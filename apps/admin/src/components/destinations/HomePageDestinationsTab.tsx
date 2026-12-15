import React, { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Home,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import {
  ApiError,
  homepageDestinationsApi,
  type ApiDestination,
} from '../../lib/api'
import { Badge, StatusBadge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { ConfirmationDialog } from './ConfirmationDialog'
import { buildPublicWebsiteUrl } from '../../lib/publicWebsiteUrl'
import { formatDestinationTypeLabel } from './helpers'

interface HomePageDestinationsTabProps {
  selectedDestinations: ApiDestination[]
  eligibleDestinations: ApiDestination[]
  displayLimit: number
  isLoading: boolean
  onRefresh: () => Promise<void>
  onNotify: (type: 'success' | 'error', message: string) => void
}

export const HomePageDestinationsTab: React.FC<HomePageDestinationsTabProps> = ({
  selectedDestinations,
  eligibleDestinations,
  displayLimit,
  isLoading,
  onRefresh,
  onNotify,
}) => {
  const [limitInput, setLimitInput] = useState<number>(displayLimit)
  const [savingLimit, setSavingLimit] = useState(false)
  const [addingId, setAddingId] = useState<string | null>(null)
  const [eligibleSearch, setEligibleSearch] = useState('')
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [removeTarget, setRemoveTarget] = useState<ApiDestination | null>(null)
  const [removing, setRemoving] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  React.useEffect(() => {
    setLimitInput(displayLimit)
  }, [displayLimit])

  const filteredEligible = useMemo(() => {
    const q = eligibleSearch.trim().toLowerCase()
    if (!q) return eligibleDestinations
    return eligibleDestinations.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.countryOrRegion.toLowerCase().includes(q),
    )
  }, [eligibleDestinations, eligibleSearch])

  const liveHomePageDestinations = useMemo(() => {
    return selectedDestinations
      .filter((d) => d.status === 'PUBLISHED' && d.addToHomePage && d.homePageVisible)
      .slice(0, displayLimit)
  }, [selectedDestinations, displayLimit])

  const liveIdSet = useMemo(
    () => new Set(liveHomePageDestinations.map((d) => d.id)),
    [liveHomePageDestinations],
  )

  const handleSaveLimit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (limitInput < 1 || limitInput > 24) {
      onNotify('error', 'Display limit must be between 1 and 24.')
      return
    }
    setSavingLimit(true)
    try {
      const { limit } = await homepageDestinationsApi.setLimit(limitInput)
      await onRefresh()
      onNotify('success', `Homepage destination display limit saved (${limit}).`)
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Failed to update display limit.')
    } finally {
      setSavingLimit(false)
    }
  }

  const handleAdd = async (dest: ApiDestination) => {
    setAddingId(dest.id)
    try {
      await homepageDestinationsApi.add(dest.id)
      await onRefresh()
      onNotify('success', `"${dest.name}" added to Home Page Destinations.`)
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Failed to add destination.')
    } finally {
      setAddingId(null)
    }
  }

  const handleConfirmRemove = async () => {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await homepageDestinationsApi.remove(removeTarget.id)
      await onRefresh()
      onNotify(
        'success',
        `"${removeTarget.name}" removed from Home Page Destinations (still Published on Destinations page).`,
      )
      setRemoveTarget(null)
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Failed to remove destination.')
    } finally {
      setRemoving(false)
    }
  }

  const handleToggleVisibility = async (dest: ApiDestination) => {
    try {
      await homepageDestinationsApi.setVisibility(dest.id, !dest.homePageVisible)
      await onRefresh()
      onNotify(
        'success',
        `Homepage visibility ${!dest.homePageVisible ? 'enabled' : 'disabled'} for "${dest.name}".`,
      )
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Failed to toggle visibility.')
    }
  }

  const commitOrder = async (newList: ApiDestination[]) => {
    try {
      await homepageDestinationsApi.reorder(newList.map((d) => d.id))
      await onRefresh()
      onNotify('success', 'Homepage destination display order saved.')
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Failed to save order.')
    }
  }

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= selectedDestinations.length) return
    const copy = [...selectedDestinations]
    const [item] = copy.splice(index, 1)
    copy.splice(targetIndex, 0, item)
    await commitOrder(copy)
  }

  const handleDropOnRow = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null)
      return
    }
    const fromIndex = selectedDestinations.findIndex((d) => d.id === draggedId)
    const toIndex = selectedDestinations.findIndex((d) => d.id === targetId)
    setDraggedId(null)
    if (fromIndex === -1 || toIndex === -1) return
    const copy = [...selectedDestinations]
    const [moved] = copy.splice(fromIndex, 1)
    copy.splice(toIndex, 0, moved)
    await commitOrder(copy)
  }

  return (
    <div className="space-y-6">
      {/* Top Control Strip: Display Limit + Preview CTA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form
          onSubmit={handleSaveLimit}
          className="lg:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBF6EF] border border-[#E8CDA9] text-[#915C27]">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Homepage Maximum Display Limit
              </h3>
              <p className="text-xs text-[#746B60] mt-0.5">
                Currently showing <strong>{liveHomePageDestinations.length}</strong> of up to{' '}
                <strong>{displayLimit}</strong> published & visible destinations on the public homepage.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="hp-limit-input" className="text-xs font-semibold text-[#514A41]">
              Max Cards:
            </label>
            <input
              id="hp-limit-input"
              type="number"
              min={1}
              max={24}
              value={limitInput}
              onChange={(e) => setLimitInput(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
              className="w-20 rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-center text-xs font-bold text-[#29271F]"
            />
            <button
              type="submit"
              disabled={savingLimit || limitInput === displayLimit}
              className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors disabled:opacity-50"
            >
              {savingLimit ? 'Saving...' : 'Save Limit'}
            </button>
          </div>
        </form>

        <div className="flex flex-col justify-between rounded-2xl border border-[#DDD6CB] bg-[#292F17] p-5 text-[#FAF8F4] shadow-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B8C983]">
              Live Public Section
            </span>
            <h3 className="text-sm font-bold text-[#FFFDFC] font-display mt-1">
              Explore the World, Your Way.
            </h3>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#A86C31] transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Section</span>
            </button>
            {(() => {
              const liveSiteUrl = buildPublicWebsiteUrl('/')
              if (!liveSiteUrl) {
                return (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#5B682E] bg-[#3C451F]/60 px-3 py-2 text-xs font-semibold text-[#B8C983] opacity-80">
                    <Globe className="h-3.5 w-3.5" />
                    <span>Set VITE_PUBLIC_WEBSITE_URL</span>
                  </span>
                )
              }
              return (
                <a
                  href={liveSiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C8E40] bg-[#3C451F] px-3 py-2 text-xs font-semibold text-[#D4DFB1] hover:bg-[#495526] transition-colors"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Open Live Site</span>
                </a>
              )
            })()}
          </div>
        </div>
      </div>

      {/* Main Split: Left Ordered Homepage List (2 cols) | Right Eligible Published Selector (1 col) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Selected Homepage Destinations */}
        <div className="xl:col-span-2 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-xs overflow-hidden">
          <div className="border-b border-[#E8E2D8] bg-[#FAF8F4] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display flex items-center gap-2">
                <Home className="h-4 w-4 text-[#915C27]" />
                Selected Home Page Destinations ({selectedDestinations.length})
              </h3>
              <p className="text-[11px] text-[#746B60] mt-0.5">
                Drag and drop rows (or use arrows) to reorder. Disabled items stay selected without appearing publicly.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs text-[#746B60]">
              Loading homepage destination configuration...
            </div>
          ) : selectedDestinations.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#29271F]">
                No destinations currently selected for the homepage.
              </p>
              <p className="text-xs text-[#746B60]">
                Select any published destination from the panel on the right to feature it on the homepage.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E2D8]">
              {selectedDestinations.map((dest, index) => {
                const isLive = liveIdSet.has(dest.id)
                const beyondLimit =
                  dest.status === 'PUBLISHED' && dest.homePageVisible && !isLive

                return (
                  <div
                    key={dest.id}
                    draggable
                    onDragStart={() => setDraggedId(dest.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnRow(dest.id)}
                    onDragEnd={() => setDraggedId(null)}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 transition-colors ${
                      draggedId === dest.id
                        ? 'bg-[#FBF6EF] opacity-60'
                        : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="cursor-grab text-[#8E8476] hover:text-[#29271F]"
                        title="Drag to reorder"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F2EEE7] border border-[#DDD6CB] text-xs font-bold text-[#29271F]">
                        {index + 1}
                      </span>

                      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-[#DDD6CB] bg-[#F2EEE7]">
                        {dest.heroImage?.url ? (
                          <img
                            src={dest.heroImage.url}
                            alt={dest.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-[#746B60]">
                            No img
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-sm text-[#29271F] truncate">{dest.name}</p>
                          <StatusBadge status={dest.status} />
                          {isLive && (
                            <Badge variant="olive" size="sm">
                              Live on Home
                            </Badge>
                          )}
                          {beyondLimit && (
                            <Badge variant="warning" size="sm">
                              Over Limit ({displayLimit})
                            </Badge>
                          )}
                          {dest.status !== 'PUBLISHED' && (
                            <Badge variant="danger" size="sm">
                              Unpublished (Hidden)
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-[#746B60] mt-0.5">
                          {dest.countryOrRegion} · {formatDestinationTypeLabel(dest.type)} ·{' '}
                          {dest.packageCount} Package{dest.packageCount === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>

                    {/* Row Controls: Visibility, Move Up/Down, Remove */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(dest)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          dest.homePageVisible
                            ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28] hover:bg-[#EAF0D8]'
                            : 'border-[#E8CDA9] bg-[#FAF3E4] text-[#82520F] hover:bg-[#F4E7D5]'
                        }`}
                        title="Toggle homepage visibility without unpublishing"
                      >
                        {dest.homePageVisible ? (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Visible</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hidden</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMove(index, -1)}
                          className="p-1.5 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === selectedDestinations.length - 1}
                          onClick={() => handleMove(index, 1)}
                          className="border-l border-[#DDD6CB] p-1.5 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setRemoveTarget(dest)}
                        className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] p-1.5 text-[#A33E32] hover:bg-[#F7DDD7] transition-colors"
                        title="Remove from Home Page"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Eligible Published Destinations Selector */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-xs flex flex-col overflow-hidden">
          <div className="border-b border-[#E8E2D8] bg-[#FAF8F4] px-5 py-4 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Add Eligible Destinations ({eligibleDestinations.length})
              </h3>
              <p className="text-[11px] text-[#746B60] mt-0.5">
                Published destinations not yet selected for the homepage.
              </p>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                value={eligibleSearch}
                onChange={(e) => setEligibleSearch(e.target.value)}
                placeholder="Filter eligible destinations..."
                className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] py-2 pl-9 pr-3 text-xs text-[#29271F]"
              />
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#E8E2D8] max-h-[540px] overflow-y-auto">
            {filteredEligible.length > 0 ? (
              filteredEligible.map((dest) => (
                <div
                  key={dest.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAF8F4]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-12 shrink-0 overflow-hidden rounded-lg border border-[#DDD6CB] bg-[#F2EEE7]">
                      {dest.heroImage?.url && (
                        <img
                          src={dest.heroImage.url}
                          alt={dest.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#29271F] truncate">{dest.name}</p>
                      <p className="text-[11px] text-[#746B60] truncate">
                        {dest.countryOrRegion} · {formatDestinationTypeLabel(dest.type)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={addingId === dest.id}
                    onClick={() => handleAdd(dest)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#647332] px-3 py-1.5 text-[11px] font-semibold text-[#FFFDFC] hover:bg-[#505C28] transition-colors disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{addingId === dest.id ? 'Adding...' : 'Add'}</span>
                  </button>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-[#746B60]">
                {eligibleDestinations.length === 0
                  ? 'All published destinations are currently selected for the homepage.'
                  : 'No eligible destinations match your search.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Homepage Destinations Section Preview Modal */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Home Page Destinations Section Preview"
        subtitle={`Rendering ${liveHomePageDestinations.length} published & visible destinations (max limit: ${displayLimit})`}
        maxWidth="4xl"
      >
        <div className="space-y-6 rounded-2xl bg-[#f8f5ee] p-6 border border-[#E8E2D8]">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#986c3d]">
              Curated places
            </p>
            <h3 className="mt-2 font-display text-3xl font-bold text-[#153b36]">
              Explore the World, Your Way.
            </h3>
            <p className="mt-2 text-xs text-[#60706c] leading-relaxed">
              From breathtaking landscapes to vibrant cities, discover destinations waiting to become part of your story.
            </p>
          </div>

          {liveHomePageDestinations.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {liveHomePageDestinations.map((destination, idx) => (
                <article
                  key={destination.id}
                  className="group overflow-hidden rounded-[1.75rem] bg-white shadow-[0_14px_35px_rgba(19,53,48,0.08)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#dcd6c9]">
                    {destination.heroImage?.url && (
                      <img
                        src={destination.heroImage.url}
                        alt={destination.heroImage.alt || destination.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#123a36]">
                      {formatDestinationTypeLabel(destination.type)}
                    </span>
                    <span className="absolute right-3.5 top-3.5 rounded-full bg-[#123a36]/85 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                      {destination.countryOrRegion}
                    </p>
                    <h4 className="font-display mt-1.5 text-2xl text-[#153b36] font-bold">
                      {destination.name}
                    </h4>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#5d6764]">
                      {destination.shortDescription || destination.introduction}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#986c3d]">
                      Explore destination <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#DDD6CB] bg-white p-8 text-center text-xs text-[#60706c]">
              No published destinations are currently enabled and visible for the homepage.
            </div>
          )}

          <div className="flex justify-end border-t border-[#E8E2D8] pt-4">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Close Preview
            </button>
          </div>
        </div>
      </Modal>

      {/* Confirmation Dialog for removing from Homepage */}
      <ConfirmationDialog
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        title="Remove Destination from Home Page"
        message={
          removeTarget
            ? `Remove "${removeTarget.name}" from Home Page Destinations? It will remain Published and available on the main Destinations page.`
            : ''
        }
        confirmLabel="Remove from Home Page"
        variant="warning"
        isSubmitting={removing}
      />
    </div>
  )
}
