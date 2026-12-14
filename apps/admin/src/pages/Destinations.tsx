import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Archive,
  CheckCircle2,
  Edit3,
  Eye,
  Grid,
  Home,
  LayoutTemplate,
  List,
  Package as PackageIcon,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import {
  ApiError,
  destinationsApi,
  homepageDestinationsApi,
  mediaApi,
  packagesApi,
  type ApiDestination,
  type ApiLinkedPackage,
  type ApiMedia,
  type DestinationFormPayload,
} from '../lib/api'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { stripHtmlToPlainText } from '../lib/richText'
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog'
import { DestinationFormModal } from '../components/destinations/DestinationFormModal'
import { DestinationPreviewModal } from '../components/destinations/DestinationPreviewModal'
import { HomePageDestinationsTab } from '../components/destinations/HomePageDestinationsTab'
import {
  DESTINATION_TYPE_OPTIONS,
  formatDestinationTypeLabel,
} from '../components/destinations/helpers'
import { useAdminStats } from '../context/AdminStatsContext'
import { useAuth } from '../context/AuthContext'

type ActiveTab = 'all' | 'homepage'

export const Destinations: React.FC = () => {
  const { refreshStats } = useAdminStats()
  const { hasPermission, hasAnyPermission } = useAuth()
  const canCreate = hasPermission('destinations', 'create')
  const canEdit = hasPermission('destinations', 'edit')
  const canDelete = hasPermission('destinations', 'delete')
  const canPublish = hasPermission('destinations', 'publish')
  const canManage = hasPermission('destinations', 'manage')
  const canArchive = hasAnyPermission([['destinations', 'delete'], ['destinations', 'manage']])
  const [activeTab, setActiveTab] = useState<ActiveTab>('all')

  // All Destinations state
  const [destinations, setDestinations] = useState<ApiDestination[]>([])
  const [countries, setCountries] = useState<string[]>([])
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    draft: 0,
    archived: 0,
    homePageSelected: 0,
  })
  const [loadingList, setLoadingList] = useState(true)

  // Home Page Destinations state
  const [hpSelected, setHpSelected] = useState<ApiDestination[]>([])
  const [hpEligible, setHpEligible] = useState<ApiDestination[]>([])
  const [hpLimit, setHpLimit] = useState(6)
  const [loadingHp, setLoadingHp] = useState(true)

  // Shared reference data (Media + Packages)
  const [allMedia, setAllMedia] = useState<ApiMedia[]>([])
  const [allPackages, setAllPackages] = useState<ApiLinkedPackage[]>([])

  // Filters & view
  const [searchTerm, setSearchTerm] = useState('')
  const [countryFilter, setCountryFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')

  // Selection & Modals
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean
    mode: 'create' | 'edit'
    initialTab: 'settings' | 'builder'
    destination: ApiDestination | null
  }>({ isOpen: false, mode: 'create', initialTab: 'settings', destination: null })
  const [previewTarget, setPreviewTarget] = useState<ApiDestination | null>(null)

  // Confirmations
  const [archiveTarget, setArchiveTarget] = useState<ApiDestination | null>(null)
  const [bulkArchiveOpen, setBulkArchiveOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiDestination | null>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  // Feedback toast
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const showNotification = useCallback((type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
  }, [])

  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(() => setNotification(null), 5000)
    return () => clearTimeout(timer)
  }, [notification])

  const loadReferenceData = useCallback(async () => {
    try {
      const [mediaRes, pkgRes] = await Promise.all([mediaApi.list(), packagesApi.list()])
      setAllMedia(mediaRes.media)
      setAllPackages(pkgRes.packages)
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        showNotification('error', err.message)
      }
    }
  }, [showNotification])

  const loadDestinations = useCallback(async () => {
    setLoadingList(true)
    try {
      const res = await destinationsApi.list({
        search: searchTerm.trim() || undefined,
        country: countryFilter,
        type: typeFilter,
        status: statusFilter,
      })
      setDestinations(res.destinations)
      setCountries(res.countries)
      setStats(res.stats)
      setSelectedIds((prev) =>
        prev.filter((id) => res.destinations.some((d) => d.id === id)),
      )
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        showNotification('error', err.message)
      }
    } finally {
      setLoadingList(false)
    }
  }, [searchTerm, countryFilter, typeFilter, statusFilter, showNotification])

  const loadHomepageConfig = useCallback(async () => {
    setLoadingHp(true)
    try {
      const res = await homepageDestinationsApi.get()
      setHpLimit(res.limit)
      setHpSelected(res.selectedDestinations)
      setHpEligible(res.eligibleDestinations)
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        showNotification('error', err.message)
      }
    } finally {
      setLoadingHp(false)
    }
  }, [showNotification])

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadDestinations(),
      loadHomepageConfig(),
      loadReferenceData(),
      refreshStats(),
    ])
  }, [loadDestinations, loadHomepageConfig, loadReferenceData, refreshStats])

  useEffect(() => {
    loadReferenceData()
    loadHomepageConfig()
  }, [loadReferenceData, loadHomepageConfig])

  useEffect(() => {
    const debounce = setTimeout(() => {
      loadDestinations()
    }, 150)
    return () => clearTimeout(debounce)
  }, [loadDestinations])

  const allVisibleIds = useMemo(() => destinations.map((d) => d.id), [destinations])
  const allChecked =
    allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedIds.includes(id))

  const toggleSelectAll = () => {
    if (allChecked) {
      setSelectedIds([])
    } else {
      setSelectedIds(allVisibleIds)
    }
  }

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleSaveDestination = async (payload: DestinationFormPayload, existingId?: string) => {
    if (existingId) {
      const { destination } = await destinationsApi.update(existingId, payload)
      await refreshAll()
      showNotification('success', `Saved changes to "${destination.name}".`)
    } else {
      const { destination } = await destinationsApi.create(payload)
      await refreshAll()
      showNotification('success', `Created destination "${destination.name}".`)
    }
  }

  const handlePublish = async (dest: ApiDestination) => {
    try {
      const { destination } = await destinationsApi.publish(dest.id)
      await refreshAll()
      showNotification('success', `"${destination.name}" is now Published.`)
    } catch (err) {
      showNotification('error', err instanceof ApiError ? err.message : 'Failed to publish destination.')
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return
    setConfirmBusy(true)
    try {
      const { destination } = await destinationsApi.archive(archiveTarget.id)
      await refreshAll()
      showNotification('success', `Archived destination "${destination.name}".`)
      setArchiveTarget(null)
    } catch (err) {
      showNotification('error', err instanceof ApiError ? err.message : 'Failed to archive destination.')
    } finally {
      setConfirmBusy(false)
    }
  }

  const handleConfirmBulkArchive = async () => {
    if (selectedIds.length === 0) return
    setConfirmBusy(true)
    try {
      const res = await destinationsApi.bulkArchive(selectedIds)
      setSelectedIds([])
      await refreshAll()
      showNotification('success', `Bulk archived ${res.archivedCount} destination(s).`)
      setBulkArchiveOpen(false)
    } catch (err) {
      showNotification('error', err instanceof ApiError ? err.message : 'Bulk archive failed.')
    } finally {
      setConfirmBusy(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setConfirmBusy(true)
    try {
      await destinationsApi.remove(deleteTarget.id)
      await refreshAll()
      showNotification('success', `Deleted destination "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteTarget(null)
      showNotification(
        'error',
        err instanceof ApiError ? err.message : 'Failed to delete destination.',
      )
    } finally {
      setConfirmBusy(false)
    }
  }

  const handleEditClick = async (
    dest: ApiDestination,
    initialTab: 'settings' | 'builder' = 'settings',
  ) => {
    try {
      const { destination } = await destinationsApi.get(dest.id)
      setFormModalState({ isOpen: true, mode: 'edit', initialTab, destination })
    } catch {
      setFormModalState({ isOpen: true, mode: 'edit', initialTab, destination: dest })
    }
  }

  const selectedNames = useMemo(
    () =>
      destinations
        .filter((d) => selectedIds.includes(d.id))
        .map((d) => `${d.name} (${d.countryOrRegion})`),
    [destinations, selectedIds],
  )

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Page Title & Live Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold text-[#29271F] font-display">Destinations</h2>
            <span className="rounded-md bg-[#F6F8EF] px-2.5 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              {stats.total} Total · {stats.published} Published · {stats.homePageSelected} Home Page
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-1">
            Manage travel destinations, package associations, visibility controls, and homepage curation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === 'all' && canCreate && (
            <button
              type="button"
              onClick={() =>
                setFormModalState({
                  isOpen: true,
                  mode: 'create',
                  initialTab: 'settings',
                  destination: null,
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add New Destination</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {notification && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold shadow-xs ${
            notification.type === 'success'
              ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
              : 'border-[#F4E7D5] bg-[#FCF0ED] text-[#A33E32]'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="rounded p-0.5 hover:bg-black/5"
            aria-label="Dismiss alert"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Two Required Tabs: All Destinations & Home Page Destinations */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD6CB]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`relative px-4 py-2.5 text-xs font-bold transition-colors border-b-2 ${
              activeTab === 'all'
                ? 'border-[#915C27] text-[#915C27]'
                : 'border-transparent text-[#746B60] hover:text-[#29271F]'
            }`}
          >
            All Destinations ({stats.total})
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setActiveTab('homepage')}
              className={`relative inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold transition-colors border-b-2 ${
                activeTab === 'homepage'
                  ? 'border-[#915C27] text-[#915C27]'
                  : 'border-transparent text-[#746B60] hover:text-[#29271F]'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home Page Destinations ({hpSelected.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: ALL DESTINATIONS */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          {/* Toolbar: Search, Country filter, Type filter, Status filter, View Toggle */}
          <div className="flex flex-col lg:flex-row gap-3 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-3.5 shadow-2xs">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                placeholder="Search destinations by name, slug, or country..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] py-2 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#29271F]"
              >
                <option value="all">All Countries</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by destination type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#29271F]"
              >
                <option value="all">All Types</option>
                {DESTINATION_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#29271F]"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published ({stats.published})</option>
                <option value="DRAFT">Draft ({stats.draft})</option>
                <option value="ARCHIVED">Archived ({stats.archived})</option>
              </select>

              <div className="flex items-center rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`rounded-lg p-1.5 transition-colors ${
                    viewMode === 'table'
                      ? 'bg-[#915C27] text-[#FFFDFC]'
                      : 'text-[#746B60] hover:text-[#29271F]'
                  }`}
                  title="Table View"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`rounded-lg p-1.5 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[#915C27] text-[#FFFDFC]'
                      : 'text-[#746B60] hover:text-[#29271F]'
                  }`}
                  title="Grid View"
                >
                  <Grid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Selection Toolbar */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#82520F]">
                {selectedIds.length} destination{selectedIds.length === 1 ? '' : 's'} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                >
                  Clear Selection
                </button>
                {canArchive && (
                  <button
                    type="button"
                    onClick={() => setBulkArchiveOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#82520F] px-3 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#69410B]"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Bulk Archive</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Destinations Table / Grid */}
          {loadingList ? (
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center text-xs text-[#746B60]">
              Loading destinations from PostgreSQL...
            </div>
          ) : destinations.length === 0 ? (
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center space-y-3">
              <p className="text-sm font-bold text-[#29271F]">No destinations found</p>
              <p className="text-xs text-[#746B60]">
                Try adjusting your search or filter criteria, or create a new destination.
              </p>
            </div>
          ) : viewMode === 'table' ? (
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E8E2D8] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={toggleSelectAll}
                          aria-label="Select all destinations"
                          className="h-4 w-4 rounded border-[#8E8476] accent-[#915C27]"
                        />
                      </th>
                      <th className="py-3 px-4">Destination</th>
                      <th className="py-3 px-4">Country</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Packages</th>
                      <th className="py-3 px-4">Home Page</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Updated At</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D8]">
                    {destinations.map((dest) => {
                      const isChecked = selectedIds.includes(dest.id)
                      return (
                        <tr
                          key={dest.id}
                          className={`transition-colors ${
                            isChecked ? 'bg-[#FBF6EF]' : 'hover:bg-[#FAF8F4]'
                          }`}
                        >
                          <td className="py-3 pl-4 pr-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleRowSelection(dest.id)}
                              aria-label={`Select ${dest.name}`}
                              className="h-4 w-4 rounded border-[#8E8476] accent-[#915C27]"
                            />
                          </td>

                          {/* Destination Thumbnail & Name */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-[#DDD6CB] bg-[#F2EEE7]">
                                {dest.heroImage?.url ? (
                                  <img
                                    src={dest.heroImage.url}
                                    alt={dest.heroImage.alt || dest.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-[10px] text-[#8E8476]">
                                    None
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-[#29271F] text-sm font-display">
                                  {dest.name}
                                </p>
                                <p className="font-mono text-[10px] text-[#746B60]">
                                  /{dest.slug} · {(dest.pageSections || []).length} section
                                  {(dest.pageSections || []).length === 1 ? '' : 's'}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-[#514A41] font-medium">
                            {dest.countryOrRegion}
                          </td>

                          <td className="py-3 px-4">
                            <Badge
                              variant={
                                dest.type === 'domestic'
                                  ? 'bronze'
                                  : dest.type === 'european'
                                    ? 'info'
                                    : 'olive'
                              }
                              size="sm"
                            >
                              {formatDestinationTypeLabel(dest.type)}
                            </Badge>
                          </td>

                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#DDD6CB] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#29271F]">
                              <PackageIcon className="h-3 w-3 text-[#915C27]" />
                              {dest.packageCount}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            {dest.addToHomePage ? (
                              dest.homePageVisible ? (
                                <Badge variant="olive" size="sm">
                                  Enabled
                                </Badge>
                              ) : (
                                <Badge variant="warning" size="sm">
                                  Hidden
                                </Badge>
                              )
                            ) : (
                              <Badge variant="neutral" size="sm">
                                Disabled
                              </Badge>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <StatusBadge status={dest.status} />
                          </td>

                          <td className="py-3 px-4 text-[#746B60] text-[11px] whitespace-nowrap">
                            {new Date(dest.updatedAt).toLocaleDateString()}
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleEditClick(dest, 'settings')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
                                    title="Edit destination settings"
                                  >
                                    <Edit3 className="h-3 w-3 text-[#915C27]" />
                                    <span>Edit</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleEditClick(dest, 'builder')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFB1] bg-[#F6F8EF] px-2.5 py-1 text-[11px] font-semibold text-[#505C28] hover:bg-[#EAF0D8]"
                                    title="Open Flexible Page Builder"
                                  >
                                    <LayoutTemplate className="h-3 w-3" />
                                    <span>Page Builder</span>
                                  </button>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => setPreviewTarget(dest)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                                title="Preview public page"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Preview</span>
                              </button>

                              {canPublish && dest.status !== 'PUBLISHED' && (
                                <button
                                  type="button"
                                  onClick={() => handlePublish(dest)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFB1] bg-[#F6F8EF] px-2.5 py-1 text-[11px] font-semibold text-[#505C28] hover:bg-[#EAF0D8]"
                                  title="Publish destination"
                                >
                                  <Send className="h-3 w-3" />
                                  <span>Publish</span>
                                </button>
                              )}

                              {canArchive && dest.status !== 'ARCHIVED' && (
                                <button
                                  type="button"
                                  onClick={() => setArchiveTarget(dest)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8CDA9] bg-[#FAF3E4] px-2.5 py-1 text-[11px] font-semibold text-[#82520F] hover:bg-[#F4E7D5]"
                                  title="Archive destination"
                                >
                                  <Archive className="h-3 w-3" />
                                  <span>Archive</span>
                                </button>
                              )}

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(dest)}
                                  className="rounded-lg border border-[#F4E7D5] bg-[#FCF0ED] p-1.5 text-[#A33E32] hover:bg-[#F7DDD7]"
                                  title="Delete destination"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {destinations.map((dest) => (
                <div
                  key={dest.id}
                  className="group rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden flex flex-col justify-between hover:border-[#8E8476] hover:shadow-md transition-all"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#F2EEE7] overflow-hidden">
                      {dest.heroImage?.url && (
                        <img
                          src={dest.heroImage.url}
                          alt={dest.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <StatusBadge status={dest.status} />
                      </div>
                      {dest.addToHomePage && (
                        <span className="absolute right-3 top-3 rounded-full bg-[#292F17]/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#D4DFB1]">
                          Home Page
                        </span>
                      )}
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            dest.type === 'domestic'
                              ? 'bronze'
                              : dest.type === 'european'
                                ? 'info'
                                : 'olive'
                          }
                          size="sm"
                        >
                          {formatDestinationTypeLabel(dest.type)}
                        </Badge>
                        <span className="text-[11px] text-[#746B60] truncate">
                          {dest.countryOrRegion}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#29271F] font-display">
                        {dest.name}
                      </h3>
                      <p className="text-xs text-[#746B60] line-clamp-2 leading-relaxed">
                        {stripHtmlToPlainText(dest.shortDescription || dest.introduction) ||
                          'No description added yet.'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] px-4 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#514A41] font-medium">
                      {dest.packageCount} package{dest.packageCount === 1 ? '' : 's'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEditClick(dest, 'builder')}
                            className="rounded-lg border border-[#D4DFB1] bg-[#F6F8EF] px-2.5 py-1 font-semibold text-[#505C28] hover:bg-[#EAF0D8]"
                          >
                            Builder
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditClick(dest, 'settings')}
                            className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
                          >
                            Edit
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewTarget(dest)}
                        className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 font-semibold text-[#915C27] hover:bg-[#FBF6EF]"
                      >
                        Preview
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HOME PAGE DESTINATIONS */}
      {activeTab === 'homepage' && (
        <HomePageDestinationsTab
          selectedDestinations={hpSelected}
          eligibleDestinations={hpEligible}
          displayLimit={hpLimit}
          isLoading={loadingHp}
          onRefresh={refreshAll}
          onNotify={showNotification}
        />
      )}

      {/* Create / Edit Modal */}
      <DestinationFormModal
        isOpen={formModalState.isOpen}
        onClose={() =>
          setFormModalState({
            isOpen: false,
            mode: 'create',
            initialTab: 'settings',
            destination: null,
          })
        }
        mode={formModalState.mode}
        initialTab={formModalState.initialTab}
        initialDestination={formModalState.destination}
        allMedia={allMedia}
        onMediaUploaded={(m) => setAllMedia((prev) => [m, ...prev])}
        allPackages={allPackages}
        availableCountries={countries}
        onSave={handleSaveDestination}
      />

      {/* Preview Modal */}
      <DestinationPreviewModal
        destination={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={(dest, tab) => handleEditClick(dest, tab)}
      />

      {/* Single Archive Confirmation */}
      <ConfirmationDialog
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive Destination"
        message={
          archiveTarget
            ? `Archive "${archiveTarget.name}"? Archived destinations are hidden from the public website and homepage.`
            : ''
        }
        confirmLabel="Archive Destination"
        variant="warning"
        isSubmitting={confirmBusy}
      />

      {/* Bulk Archive Confirmation */}
      <ConfirmationDialog
        isOpen={bulkArchiveOpen}
        onClose={() => setBulkArchiveOpen(false)}
        onConfirm={handleConfirmBulkArchive}
        title="Bulk Archive Selected Destinations"
        message={`Are you sure you want to archive ${selectedIds.length} selected destination(s)? They will no longer be visible on the public website.`}
        confirmLabel={`Archive ${selectedIds.length} Destination(s)`}
        variant="warning"
        isSubmitting={confirmBusy}
        detailsList={selectedNames}
      />

      {/* Delete Destination Confirmation / Relationship Protection */}
      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Destination"
        message={
          deleteTarget && deleteTarget.packageCount > 0
            ? `"${deleteTarget.name}" currently has ${deleteTarget.packageCount} linked travel package(s). Attempting deletion will be blocked until its package relationships are unlinked or reassigned, or you can Archive it instead.`
            : deleteTarget
              ? `Permanently delete "${deleteTarget.name}"? This action cannot be undone.`
              : ''
        }
        confirmLabel={
          deleteTarget && deleteTarget.packageCount > 0 ? 'Attempt Delete Check' : 'Delete Permanently'
        }
        variant="danger"
        isSubmitting={confirmBusy}
      />
    </div>
  )
}
