import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  Building,
  Car,
  CheckCircle2,
  Edit3,
  Eye,
  MapPin,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react'
import {
  ApiError,
  destinationsApi,
  mediaApi,
  packagesApi,
  type ApiDestination,
  type ApiItineraryDay,
  type ApiMedia,
  type ApiPackage,
  type PackageFormPayload,
} from '../lib/api'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { RichTextContent } from '../components/ui/RichTextContent'
import { isRichTextEmpty } from '../lib/richText'
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog'
import { ItineraryDayDrawer } from '../components/packages/ItineraryDayDrawer'
import { ItineraryPreviewModal } from '../components/packages/ItineraryPreviewModal'
import { PackageFormDrawer } from '../components/packages/PackageFormDrawer'
import { useAuth } from '../context/AuthContext'

export const Itineraries: React.FC = () => {
  const [searchParams] = useSearchParams()
  const { hasPermission } = useAuth()
  const canCreate = hasPermission('packages', 'create')
  const canEdit = hasPermission('packages', 'edit')
  const [packages, setPackages] = useState<ApiPackage[]>([])
  const [allDestinations, setAllDestinations] = useState<ApiDestination[]>([])
  const [allMedia, setAllMedia] = useState<ApiMedia[]>([])
  const [selectedPackageId, setSelectedPackageId] = useState<string>('')
  const [loading, setLoading] = useState(true)

  const [dayDrawerState, setDayDrawerState] = useState<{
    isOpen: boolean
    mode: 'add' | 'edit'
    day: ApiItineraryDay | null
  }>({ isOpen: false, mode: 'add', day: null })

  const [createItineraryOpen, setCreateItineraryOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [deleteDayTarget, setDeleteDayTarget] = useState<ApiItineraryDay | null>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
  }, [])

  useEffect(() => {
    if (!notification) return
    const t = setTimeout(() => setNotification(null), 5000)
    return () => clearTimeout(t)
  }, [notification])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [pkgRes, destRes, mediaRes] = await Promise.all([
        packagesApi.list(),
        destinationsApi.list(),
        mediaApi.list(),
      ])
      setPackages(pkgRes.packages)
      setAllDestinations(destRes.destinations)
      setAllMedia(mediaRes.media)

      const requestedId = searchParams.get('packageId')
      setSelectedPackageId((prev) => {
        if (requestedId && pkgRes.packages.some((p) => p.id === requestedId)) return requestedId
        if (prev && pkgRes.packages.some((p) => p.id === prev)) return prev
        return pkgRes.packages[0]?.id || ''
      })
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) notify('error', err.message)
    } finally {
      setLoading(false)
    }
  }, [searchParams, notify])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const currentPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) || packages[0] || null,
    [packages, selectedPackageId],
  )

  const commitItinerary = async (pkgId: string, updatedDays: ApiItineraryDay[], msg: string) => {
    const reindexed = updatedDays.map((d, idx) => ({ ...d, day: idx + 1 }))
    const { package: saved } = await packagesApi.update(pkgId, { itinerary: reindexed })
    setPackages((prev) => prev.map((p) => (p.id === saved.id ? saved : p)))
    notify('success', msg)
  }

  const handleSaveDay = async (dayInput: ApiItineraryDay) => {
    if (!currentPackage) return
    const existing = currentPackage.itinerary || []
    if (dayDrawerState.mode === 'edit') {
      const updated = existing.map((d) => (d.id === dayInput.id ? dayInput : d))
      await commitItinerary(
        currentPackage.id,
        updated,
        `Updated Day ${dayInput.day} ("${dayInput.title}").`,
      )
    } else {
      const updated = [...existing, { ...dayInput, day: existing.length + 1 }]
      await commitItinerary(
        currentPackage.id,
        updated,
        `Added Day ${updated.length} ("${dayInput.title}") to "${currentPackage.title}".`,
      )
    }
  }

  const handleMoveDay = async (index: number, direction: -1 | 1) => {
    if (!currentPackage) return
    const list = [...(currentPackage.itinerary || [])]
    const target = index + direction
    if (target < 0 || target >= list.length) return
    const [moved] = list.splice(index, 1)
    list.splice(target, 0, moved)
    await commitItinerary(currentPackage.id, list, 'Reordered itinerary days.')
  }

  const handleConfirmDeleteDay = async () => {
    if (!currentPackage || !deleteDayTarget) return
    setConfirmBusy(true)
    try {
      const remaining = (currentPackage.itinerary || []).filter(
        (d) => d.id !== deleteDayTarget.id,
      )
      await commitItinerary(
        currentPackage.id,
        remaining,
        `Removed Day ${deleteDayTarget.day} from itinerary.`,
      )
      setDeleteDayTarget(null)
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to remove day.')
    } finally {
      setConfirmBusy(false)
    }
  }

  const handleCreateItineraryPackage = async (payload: PackageFormPayload) => {
    const { package: created } = await packagesApi.create(payload)
    await loadAll()
    setSelectedPackageId(created.id)
    notify('success', `Created new itinerary package "${created.title}".`)
  }

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Itinerary Timeline Builder
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              {packages.length} Packages
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Create package itineraries, add or edit day-by-day plans, reorder schedules, and preview public accordions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <button
              type="button"
              onClick={() => setCreateItineraryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Create Itinerary</span>
            </button>
          )}

          {currentPackage && (
            <>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setDayDrawerState({ isOpen: true, mode: 'add', day: null })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#647332] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Day</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
              >
                <Eye className="h-3.5 w-3.5 text-[#915C27]" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {notification && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
            notification.type === 'success'
              ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
              : 'border-[#F4E7D5] bg-[#FCF0ED] text-[#A33E32]'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notification.message}</span>
          </div>
          <button type="button" onClick={() => setNotification(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Package Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {packages.map((pkg) => (
          <button
            key={pkg.id}
            type="button"
            onClick={() => setSelectedPackageId(pkg.id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              currentPackage?.id === pkg.id
                ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                : 'border border-[#DDD6CB] bg-[#FFFDFC] text-[#514A41] hover:border-[#8E8476] hover:text-[#29271F]'
            }`}
          >
            <span>{pkg.title}</span>
            <span
              className={`rounded px-1.5 py-0.2 text-[10px] ${
                currentPackage?.id === pkg.id
                  ? 'bg-[#74481E] text-[#FFFDFC]'
                  : 'bg-[#F2EEE7] text-[#746B60]'
              }`}
            >
              {pkg.itinerary.length}D
            </span>
          </button>
        ))}
      </div>

      {/* Active Package Itinerary */}
      {loading ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-10 text-center text-xs text-[#746B60]">
          Loading itineraries from PostgreSQL...
        </div>
      ) : !currentPackage ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-10 text-center text-xs text-[#746B60]">
          No travel packages found. Click &quot;Create Itinerary&quot; to create one.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E2D8] pb-4 mb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-xs font-bold text-[#915C27] border border-[#E8CDA9]">
                  {currentPackage.identifier}
                </span>
                <Badge
                  variant={currentPackage.travelType === 'international' ? 'olive' : 'bronze'}
                  size="sm"
                >
                  {currentPackage.travelType}
                </Badge>
                <StatusBadge status={currentPackage.status} />
                <span className="text-xs text-[#746B60]">
                  Destination: <strong className="text-[#29271F]">{currentPackage.destinationName}</strong>
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#29271F] font-display mt-1">
                {currentPackage.title}
              </h3>
              {!isRichTextEmpty(currentPackage.summary) && (
                <RichTextContent
                  value={currentPackage.summary}
                  className="text-xs text-[#746B60] mt-0.5"
                />
              )}
            </div>

            <div className="text-right sm:border-l sm:border-[#E8E2D8] sm:pl-6 shrink-0">
              <span className="text-[11px] text-[#746B60]">
                {currentPackage.showPrice ? 'Starting from' : 'Price hidden publicly'}
              </span>
              <p className="text-xl font-extrabold text-[#915C27] font-display">
                ₹{currentPackage.startingPrice.toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-[#746B60] font-medium">
                {currentPackage.days} Days / {currentPackage.nights} Nights ·{' '}
                {currentPackage.itinerary.length} Mapped Days
              </span>
            </div>
          </div>

          {currentPackage.itinerary.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] p-10 text-center space-y-3">
              <p className="text-sm font-bold text-[#29271F]">No itinerary days added yet</p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setDayDrawerState({ isOpen: true, mode: 'add', day: null })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#647332] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Day 01</span>
                </button>
              )}
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#DDD6CB]">
              {currentPackage.itinerary.map((day, idx) => (
                <div key={day.id} className="relative group">
                  <div className="absolute -left-6 sm:-left-8 top-1 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-[#915C27] text-[#FFFDFC] font-bold text-[10px] sm:text-xs shadow-xs">
                    {day.day}
                  </div>

                  <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 sm:p-5 transition-all group-hover:border-[#8E8476] group-hover:bg-[#FFFDFC]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3 mb-3">
                      <div>
                        <span className="text-[11px] font-bold text-[#915C27] uppercase tracking-wider">
                          Day {String(day.day).padStart(2, '0')}
                        </span>
                        <h4 className="text-base font-bold text-[#29271F] font-display">
                          {day.title}
                        </h4>
                        {day.location && (
                          <span className="text-xs text-[#746B60] flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 text-[#8E8476]" />
                            {day.location}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {day.transfer && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#FBF6EF] border border-[#E8CDA9] px-2 py-1 text-[#915C27] font-medium">
                            <Car className="h-3 w-3 text-[#915C27]" />
                            {day.transfer}
                          </span>
                        )}
                        {day.meals.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#F6F8EF] border border-[#D4DFB1] px-2 py-1 text-[#505C28] font-medium">
                            <Utensils className="h-3 w-3" />
                            {day.meals.join(', ')}
                          </span>
                        )}

                        {canEdit && (
                          <div className="flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => setDayDrawerState({ isOpen: true, mode: 'edit', day })}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
                            >
                              <Edit3 className="h-3 w-3 text-[#915C27]" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveDay(idx, -1)}
                              className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 disabled:opacity-30"
                              title="Move day earlier"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === currentPackage.itinerary.length - 1}
                              onClick={() => handleMoveDay(idx, 1)}
                              className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 disabled:opacity-30"
                              title="Move day later"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteDayTarget(day)}
                              className="rounded-lg border border-[#F4E7D5] bg-[#FCF0ED] p-1 text-[#A33E32] hover:bg-[#F7DDD7]"
                              title="Remove day"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {!isRichTextEmpty(day.description) && (
                      <RichTextContent
                        value={day.description}
                        className="text-xs sm:text-sm text-[#514A41] leading-relaxed"
                      />
                    )}

                    {day.activities.length > 0 && (
                      <div className="mt-3.5 space-y-1.5 border-t border-[#E8E2D8] pt-3">
                        <span className="text-[11px] font-bold text-[#746B60] uppercase tracking-wider">
                          Scheduled Sightseeing & Activities
                        </span>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {day.activities.map((act) => (
                            <span
                              key={act.id}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFDFC] border border-[#DDD6CB] px-2.5 py-1 text-xs text-[#29271F]"
                            >
                              <CheckCircle2 className="h-3 w-3 text-[#647332]" />
                              {act.text}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {day.accommodation && (
                      <div className="mt-3 flex items-center gap-2 text-xs text-[#514A41] bg-[#F2EEE7] p-2.5 rounded-lg border border-[#DDD6CB]">
                        <Building className="h-3.5 w-3.5 text-[#915C27] shrink-0" />
                        <span>
                          Overnight: <strong className="text-[#29271F]">{day.accommodation}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Single Day Drawer */}
      {currentPackage && (
        <ItineraryDayDrawer
          isOpen={dayDrawerState.isOpen}
          onClose={() => setDayDrawerState({ isOpen: false, mode: 'add', day: null })}
          mode={dayDrawerState.mode}
          initialDay={dayDrawerState.day}
          nextDayNumber={(currentPackage.itinerary || []).length + 1}
          packageTitle={currentPackage.title}
          onSave={handleSaveDay}
        />
      )}

      {/* Create Full New Package + Itinerary Drawer */}
      <PackageFormDrawer
        isOpen={createItineraryOpen}
        onClose={() => setCreateItineraryOpen(false)}
        mode="create"
        initialTab="itinerary"
        allDestinations={allDestinations}
        allMedia={allMedia}
        onMediaUploaded={(m) => setAllMedia((prev) => [m, ...prev])}
        onSave={handleCreateItineraryPackage}
      />

      {/* Public Itinerary Accordion Preview Modal */}
      <ItineraryPreviewModal
        pkg={previewOpen ? currentPackage : null}
        onClose={() => setPreviewOpen(false)}
      />

      {/* Delete Day Confirmation */}
      <ConfirmationDialog
        isOpen={!!deleteDayTarget}
        onClose={() => setDeleteDayTarget(null)}
        onConfirm={handleConfirmDeleteDay}
        title="Remove Itinerary Day"
        message={
          deleteDayTarget
            ? `Remove Day ${deleteDayTarget.day} ("${deleteDayTarget.title}")? Remaining days will automatically renumber.`
            : ''
        }
        confirmLabel="Remove Day"
        variant="danger"
        isSubmitting={confirmBusy}
      />
    </div>
  )
}
