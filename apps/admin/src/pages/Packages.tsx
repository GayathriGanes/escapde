import React, { useCallback, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Archive,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  Grid,
  Info,
  List,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react'
import {
  ApiError,
  destinationsApi,
  mediaApi,
  packagesApi,
  type ApiDestination,
  type ApiMedia,
  type ApiPackage,
  type PackageFormPayload,
} from '../lib/api'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { stripHtmlToPlainText } from '../lib/richText'
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog'
import { VisibilityToggle } from '../components/destinations/VisibilityToggle'
import { PackageDetailsModal } from '../components/packages/PackageDetailsModal'
import { PackageFormDrawer } from '../components/packages/PackageFormDrawer'
import { PackagePreviewModal } from '../components/packages/PackagePreviewModal'
import { useAdminStats } from '../context/AdminStatsContext'
import { useAuth } from '../context/AuthContext'

export const Packages: React.FC = () => {
  const { refreshStats } = useAdminStats()
  const { hasPermission, hasAnyPermission } = useAuth()
  const canCreate = hasPermission('packages', 'create')
  const canEdit = hasPermission('packages', 'edit')
  const canPublish = hasPermission('packages', 'publish')
  const canArchive = hasAnyPermission([['packages', 'delete'], ['packages', 'manage']])
  const [packages, setPackages] = useState<ApiPackage[]>([])
  const [allDestinations, setAllDestinations] = useState<ApiDestination[]>([])
  const [allMedia, setAllMedia] = useState<ApiMedia[]>([])
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, archived: 0 })
  const [loading, setLoading] = useState(true)

  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'domestic' | 'international'>('all')
  const [collectionFilter, setCollectionFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')

  const [drawerState, setDrawerState] = useState<{
    isOpen: boolean
    mode: 'create' | 'edit'
    tab: 'details' | 'itinerary'
    pkg: ApiPackage | null
  }>({ isOpen: false, mode: 'create', tab: 'details', pkg: null })

  const [detailsTarget, setDetailsTarget] = useState<ApiPackage | null>(null)
  const [previewTarget, setPreviewTarget] = useState<ApiPackage | null>(null)
  const [archiveTarget, setArchiveTarget] = useState<ApiPackage | null>(null)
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

  const loadPackages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await packagesApi.list({
        search: searchTerm.trim() || undefined,
        travelType: typeFilter,
        collection: collectionFilter,
        status: statusFilter,
      })
      setPackages(res.packages)
      setStats(res.stats)
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) notify('error', err.message)
    } finally {
      setLoading(false)
    }
  }, [searchTerm, typeFilter, collectionFilter, statusFilter, notify])

  const loadReferenceData = useCallback(async () => {
    try {
      const [destRes, mediaRes] = await Promise.all([destinationsApi.list(), mediaApi.list()])
      setAllDestinations(destRes.destinations)
      setAllMedia(mediaRes.media)
    } catch {
      // Handled via auth redirect or main error
    }
  }, [])

  useEffect(() => {
    loadReferenceData()
  }, [loadReferenceData])

  useEffect(() => {
    const t = setTimeout(() => {
      loadPackages()
    }, 150)
    return () => clearTimeout(t)
  }, [loadPackages])

  const handleSavePackage = async (payload: PackageFormPayload, existingId?: string) => {
    if (existingId) {
      const { package: updated } = await packagesApi.update(existingId, payload)
      await Promise.all([loadPackages(), refreshStats()])
      notify('success', `Saved changes to "${updated.title}".`)
    } else {
      const { package: created } = await packagesApi.create(payload)
      await Promise.all([loadPackages(), refreshStats()])
      notify('success', `Created travel package "${created.title}".`)
    }
  }

  const handleTogglePriceVisibility = async (pkg: ApiPackage, next: boolean) => {
    try {
      await packagesApi.update(pkg.id, { showPrice: next })
      await loadPackages()
      notify(
        'success',
        `Price for "${pkg.title}" is now ${next ? 'shown on website' : 'hidden on website'}.`,
      )
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to update price visibility.')
    }
  }

  const handlePublish = async (pkg: ApiPackage) => {
    try {
      await packagesApi.publish(pkg.id)
      await Promise.all([loadPackages(), refreshStats()])
      notify('success', `"${pkg.title}" is now Published.`)
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to publish package.')
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return
    setConfirmBusy(true)
    try {
      await packagesApi.archive(archiveTarget.id)
      await Promise.all([loadPackages(), refreshStats()])
      notify('success', `Archived package "${archiveTarget.title}".`)
      setArchiveTarget(null)
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to archive package.')
    } finally {
      setConfirmBusy(false)
    }
  }

  const openEditDrawer = (pkg: ApiPackage, tab: 'details' | 'itinerary' = 'details') => {
    setDrawerState({ isOpen: true, mode: 'edit', tab, pkg })
  }

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header controls bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">Travel Packages</h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              {stats.total} Total · {stats.published} Published · {stats.archived} Archived
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Create, edit, preview, manage price visibility, and archive curated packages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <NavLink
            to="/itineraries"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
          >
            <Calendar className="h-4 w-4 text-[#915C27]" />
            <span>Itineraries</span>
          </NavLink>

          {canCreate && (
            <button
              type="button"
              onClick={() =>
                setDrawerState({ isOpen: true, mode: 'create', tab: 'details', pkg: null })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Create Package</span>
            </button>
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

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row gap-3 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-3.5 shadow-2xs">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
          <input
            type="text"
            placeholder="Search by package title, code (ESC-CH-076), or destination..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] py-2 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by travel type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'domestic' | 'international')}
            className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Types</option>
            <option value="international">International</option>
            <option value="domestic">Domestic</option>
          </select>

          <select
            aria-label="Filter by collection"
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
            className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-medium capitalize"
          >
            <option value="all">All Collections</option>
            {['romance', 'family', 'explore', 'adventure', 'luxe', 'escape', 'cultural'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-3 py-2 text-xs font-medium"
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
              className={`rounded-lg p-1.5 ${
                viewMode === 'table' ? 'bg-[#915C27] text-[#FFFDFC]' : 'text-[#746B60]'
              }`}
              title="Table View"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-1.5 ${
                viewMode === 'grid' ? 'bg-[#915C27] text-[#FFFDFC]' : 'text-[#746B60]'
              }`}
              title="Grid View"
            >
              <Grid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Package Listing */}
      {loading ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center text-xs text-[#746B60]">
          Loading packages from PostgreSQL...
        </div>
      ) : packages.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center space-y-2">
          <p className="text-sm font-bold text-[#29271F]">No travel packages found</p>
          <p className="text-xs text-[#746B60]">
            Adjust your filters or click &quot;Create Package&quot; to add a new package.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E2D8] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Package</th>
                  <th className="py-3 px-4">Destination</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Starting Price</th>
                  <th className="py-3 px-4">Price Visibility</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D8]">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-[#FAF8F4] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-[#DDD6CB] bg-[#F2EEE7]">
                          {pkg.coverImage?.url && (
                            <img
                              src={pkg.coverImage.url}
                              alt={pkg.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-[#29271F] font-display">{pkg.title}</p>
                          <p className="font-mono text-[10px] text-[#915C27] font-semibold">
                            {pkg.identifier} · {pkg.collection}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#514A41] font-medium">
                      {pkg.destinationName}
                    </td>
                    <td className="py-3 px-4 text-[#514A41] whitespace-nowrap">
                      {pkg.days}D / {pkg.nights}N · {pkg.itinerary.length} mapped days
                    </td>
                    <td className="py-3 px-4 font-bold text-[#915C27] whitespace-nowrap">
                      ₹{pkg.startingPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      {canEdit ? (
                        <VisibilityToggle
                          visible={pkg.showPrice}
                          ariaLabel={`Toggle price visibility for ${pkg.title}`}
                          onChange={(next) => handleTogglePriceVisibility(pkg, next)}
                        />
                      ) : (
                        <span className="text-[11px] text-[#746B60]">
                          {pkg.showPrice ? 'Visible' : 'Hidden'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={pkg.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditDrawer(pkg, 'details')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
                          >
                            <Edit3 className="h-3 w-3 text-[#915C27]" />
                            <span>Edit</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewTarget(pkg)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailsTarget(pkg)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                        >
                          <Info className="h-3 w-3 text-[#647332]" />
                          <span>Details</span>
                        </button>
                        {canPublish && pkg.status !== 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() => handlePublish(pkg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFB1] bg-[#F6F8EF] px-2.5 py-1 text-[11px] font-semibold text-[#505C28] hover:bg-[#EAF0D8]"
                          >
                            <Send className="h-3 w-3" />
                            <span>Publish</span>
                          </button>
                        )}
                        {canArchive && pkg.status !== 'ARCHIVED' && (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(pkg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E8CDA9] bg-[#FAF3E4] px-2.5 py-1 text-[11px] font-semibold text-[#82520F] hover:bg-[#F4E7D5]"
                          >
                            <Archive className="h-3 w-3" />
                            <span>Archive</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="group rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden flex flex-col justify-between hover:border-[#8E8476] hover:shadow-md transition-all"
            >
              <div>
                <div className="p-4 pb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-[11px] font-bold text-[#915C27] border border-[#E8CDA9]">
                      {pkg.identifier}
                    </span>
                    {pkg.featured && (
                      <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-[10px] font-bold text-[#82520F] border border-[#E8CDA9]">
                        ★ Featured
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={pkg.travelType === 'international' ? 'olive' : 'bronze'} size="sm">
                      {pkg.travelType}
                    </Badge>
                    <StatusBadge status={pkg.status} />
                  </div>
                </div>

                <div className="px-4 pb-3">
                  <h3 className="text-base font-bold text-[#29271F] font-display">{pkg.title}</h3>
                  <p className="text-xs text-[#746B60] mt-1 line-clamp-2">
                    {stripHtmlToPlainText(pkg.summary)}
                  </p>
                </div>

                <div className="mx-4 mb-3 grid grid-cols-2 gap-2 rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-3 text-xs">
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">Destination</span>
                    <p className="font-semibold mt-0.5">{pkg.destinationName}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">Pacing</span>
                    <p className="font-semibold mt-0.5">{pkg.days}D / {pkg.nights}N</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">Starting Price</span>
                    <p className="text-base font-extrabold text-[#915C27] font-display">
                      ₹{pkg.startingPrice.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <VisibilityToggle
                    visible={pkg.showPrice}
                    onChange={(next) => handleTogglePriceVisibility(pkg, next)}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditDrawer(pkg, 'details')}
                    className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F2EEE7]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTarget(pkg)}
                    className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F2EEE7]"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailsTarget(pkg)}
                    className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F2EEE7]"
                  >
                    Details
                  </button>
                  {pkg.status !== 'ARCHIVED' && (
                    <button
                      type="button"
                      onClick={() => setArchiveTarget(pkg)}
                      className="ml-auto rounded-lg border border-[#E8CDA9] bg-[#FAF3E4] px-2.5 py-1 text-[11px] font-semibold text-[#82520F]"
                    >
                      Archive
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Package Drawer */}
      <PackageFormDrawer
        isOpen={drawerState.isOpen}
        onClose={() =>
          setDrawerState({ isOpen: false, mode: 'create', tab: 'details', pkg: null })
        }
        mode={drawerState.mode}
        initialTab={drawerState.tab}
        initialPackage={drawerState.pkg}
        allDestinations={allDestinations}
        allMedia={allMedia}
        onMediaUploaded={(m) => setAllMedia((prev) => [m, ...prev])}
        onSave={handleSavePackage}
      />

      {/* Package Details Modal */}
      <PackageDetailsModal
        pkg={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEdit={(p) => openEditDrawer(p, 'details')}
        onPreview={(p) => setPreviewTarget(p)}
      />

      {/* Package Public Preview Modal */}
      <PackagePreviewModal
        pkg={previewTarget}
        onClose={() => setPreviewTarget(null)}
        onEdit={(p) => openEditDrawer(p, 'details')}
      />

      {/* Archive Package Confirmation */}
      <ConfirmationDialog
        isOpen={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive Travel Package"
        message={
          archiveTarget
            ? `Archive "${archiveTarget.title}" (${archiveTarget.identifier})? Archived packages are hidden from the public website.`
            : ''
        }
        confirmLabel="Archive Package"
        variant="warning"
        isSubmitting={confirmBusy}
      />
    </div>
  )
}
