import React, { useCallback, useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageSquare,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import {
  ApiError,
  enquiriesApi,
  type ApiEnquiry,
  type EnquiryStatus,
} from '../lib/api'
import { StatusBadge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'

const STATUS_TABS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'NEW', label: 'NEW' },
  { key: 'CONTACTED', label: 'CONTACTED' },
  { key: 'QUALIFIED', label: 'QUALIFIED' },
  { key: 'QUOTATION_SENT', label: 'QUOTATION SENT' },
  { key: 'FOLLOW_UP', label: 'FOLLOW UP' },
]

const ALL_STATUSES: EnquiryStatus[] = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'QUOTATION_SENT',
  'FOLLOW_UP',
  'CONVERTED',
  'LOST',
]

export const Enquiries: React.FC = () => {
  const [enquiries, setEnquiries] = useState<ApiEnquiry[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [stats, setStats] = useState<{ total: number; byStatus: Record<string, number> }>({
    total: 0,
    byStatus: {},
  })
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [selectedEnquiry, setSelectedEnquiry] = useState<ApiEnquiry | null>(null)

  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
  }, [])

  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(() => setNotification(null), 4000)
    return () => clearTimeout(timer)
  }, [notification])

  const loadEnquiries = useCallback(async () => {
    setLoading(true)
    try {
      const res = await enquiriesApi.list({
        search: searchTerm.trim() || undefined,
        status: statusFilter,
        type: typeFilter,
        page,
        limit: 25,
      })
      setEnquiries(res.enquiries)
      setTotal(res.total)
      setTotalPages(res.totalPages)
      setStats(res.stats)
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        notify('error', err.message)
      }
    } finally {
      setLoading(false)
    }
  }, [searchTerm, statusFilter, typeFilter, page, notify])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEnquiries()
    }, 180)
    return () => clearTimeout(timer)
  }, [loadEnquiries])

  const handleUpdateStatus = async (newStatus: EnquiryStatus) => {
    if (!selectedEnquiry || updatingStatus) return
    setUpdatingStatus(true)
    try {
      const res = await enquiriesApi.updateStatus(selectedEnquiry.id, newStatus)
      setEnquiries((prev) => prev.map((e) => (e.id === res.enquiry.id ? res.enquiry : e)))
      setSelectedEnquiry(res.enquiry)
      notify('success', `Updated status for ${res.enquiry.name} to ${newStatus.replace('_', ' ')}.`)
      loadEnquiries()
    } catch (err) {
      if (err instanceof ApiError) {
        notify('error', err.message)
      }
    } finally {
      setUpdatingStatus(false)
    }
  }

  return (
    <div className="space-y-6 text-[#29271F]">
      {notification && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold ${
            notification.type === 'success'
              ? 'border-[#B8D5D6] bg-[#EDF5F4] text-[#1E4B4E]'
              : 'border-[#E6C5BF] bg-[#FBF2F0] text-[#8F3526]'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notification.message}
          </span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="rounded p-1 hover:bg-black/5"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Customer Enquiries &amp; Leads
            </h2>
            <span className="rounded bg-[#EDF5F4] px-2 py-0.5 text-xs font-semibold text-[#2D6467] border border-[#B8D5D6]">
              {stats.total} Inbound Requests
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Coordinate trip preferences, track lead stages, and prepare tailored offline quotations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadEnquiries}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#FAF8F4] transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <NavLink
            to="/quotations"
            className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
          >
            <FileText className="h-4 w-4 stroke-[2.2]" />
            <span>Go to Quotations</span>
          </NavLink>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
          <input
            type="text"
            placeholder="Search by client name, email, phone number, package or destination..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
          />
        </div>

        <select
          aria-label="Filter by enquiry type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41]"
        >
          <option value="all">All Types</option>
          <option value="general">General</option>
          <option value="package">Package</option>
          <option value="custom-trip">Custom Trip</option>
          <option value="partnership">Partnership</option>
        </select>

        <div className="flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-1 self-start lg:self-auto overflow-x-auto max-w-full">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.key === 'all' ? stats.total : (stats.byStatus[tab.key] ?? 0)
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key)
                  setPage(1)
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors uppercase ${
                  statusFilter === tab.key
                    ? 'bg-[#29271F] text-[#FFFDFC] shadow-xs'
                    : 'text-[#746B60] hover:text-[#29271F]'
                }`}
              >
                {tab.label} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {/* Enquiries Table */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8E2D8] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Contact Channels</th>
                <th className="py-3 px-4">Package / Destination</th>
                <th className="py-3 px-4">Travel Date</th>
                <th className="py-3 px-4">Guests</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8]">
              {loading && enquiries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#746B60]">
                    Loading enquiries from PostgreSQL...
                  </td>
                </tr>
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <MessageSquare className="mx-auto h-7 w-7 text-[#BDB3A5] mb-2" />
                    <p className="font-semibold text-[#29271F]">No enquiries found</p>
                    <p className="text-[11px] text-[#746B60] mt-1">
                      {searchTerm || statusFilter !== 'all' || typeFilter !== 'all'
                        ? 'Try adjusting your search or filter selections.'
                        : 'Inbound requests from the public website forms will appear here automatically.'}
                    </p>
                  </td>
                </tr>
              ) : (
                enquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-[#FAF8F4] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#29271F]">{enq.name}</p>
                      <span className="text-[10px] text-[#746B60] uppercase font-medium">
                        {enq.type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#29271F]">{enq.phone}</p>
                      <p className="text-[11px] text-[#746B60]">{enq.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#915C27]">
                        {enq.packageName || enq.destination || enq.subject || enq.companyName || 'General Enquiry'}
                      </p>
                      {enq.packageIdentifier && (
                        <span className="text-[10px] text-[#746B60] font-mono">
                          {enq.packageIdentifier}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#514A41]">
                      {enq.preferredDate || 'Flexible'}
                    </td>
                    <td className="py-3 px-4 text-[#514A41]">
                      {enq.adults != null
                        ? `${enq.adults} Adults${enq.children ? ` + ${enq.children} Ch` : ''}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={enq.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiry(enq)}
                        className="rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {total > 0 && (
          <div className="flex items-center justify-between border-t border-[#E8E2D8] bg-[#FAF8F4] px-4 py-3 text-xs text-[#746B60]">
            <span>
              Showing <strong className="text-[#29271F]">{enquiries.length}</strong> of{' '}
              <strong className="text-[#29271F]">{total}</strong> enquiries
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="text-[11px] font-semibold text-[#514A41]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <Modal
          isOpen={!!selectedEnquiry}
          onClose={() => setSelectedEnquiry(null)}
          title={`Enquiry: ${selectedEnquiry.name}`}
          subtitle={`Submitted ${new Date(selectedEnquiry.createdAt).toLocaleString()}`}
          maxWidth="3xl"
        >
          <div className="space-y-5 text-xs text-[#29271F]">
            {/* Quick Contact & Trip Details */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Phone</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedEnquiry.phone}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Email</span>
                <p className="font-semibold text-[#29271F] mt-0.5 truncate">
                  {selectedEnquiry.email}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                  Travel Date
                </span>
                <p className="font-semibold text-[#915C27] mt-0.5">
                  {selectedEnquiry.preferredDate || 'Flexible'}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                  Assigned Admin
                </span>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {selectedEnquiry.assignedTo}
                </p>
              </div>
            </div>

            {(selectedEnquiry.packageName ||
              selectedEnquiry.destination ||
              selectedEnquiry.companyName ||
              selectedEnquiry.subject) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3.5">
                {(selectedEnquiry.packageName || selectedEnquiry.destination) && (
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                      Package / Destination
                    </span>
                    <p className="font-semibold text-[#915C27] mt-0.5">
                      {selectedEnquiry.packageName || selectedEnquiry.destination}
                      {selectedEnquiry.packageIdentifier
                        ? ` (${selectedEnquiry.packageIdentifier})`
                        : ''}
                    </p>
                  </div>
                )}
                {selectedEnquiry.subject && (
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                      Subject
                    </span>
                    <p className="font-semibold text-[#29271F] mt-0.5">
                      {selectedEnquiry.subject}
                    </p>
                  </div>
                )}
                {selectedEnquiry.companyName && (
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                      Partner Company
                    </span>
                    <p className="font-semibold text-[#29271F] mt-0.5">
                      {selectedEnquiry.companyName}
                      {selectedEnquiry.businessType ? ` (${selectedEnquiry.businessType})` : ''}
                    </p>
                  </div>
                )}
                {selectedEnquiry.collaborationInterest && (
                  <div>
                    <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                      Collaboration Interest
                    </span>
                    <p className="font-semibold text-[#29271F] mt-0.5">
                      {selectedEnquiry.collaborationInterest}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Inbound Requirement Message */}
            {selectedEnquiry.message && (
              <div>
                <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                  Client Requirements Message
                </h4>
                <p className="text-[#514A41] leading-relaxed bg-[#FAF8F4] p-4 rounded-xl border border-[#DDD6CB] text-sm">
                  &ldquo;{selectedEnquiry.message}&rdquo;
                </p>
              </div>
            )}

            {/* Trip Planner JSON Summary */}
            {selectedEnquiry.tripDetails && Object.keys(selectedEnquiry.tripDetails).length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                  Custom Trip Planner Preferences
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
                  {Object.entries(selectedEnquiry.tripDetails)
                    .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
                    .map(([key, val]) => (
                      <div key={key}>
                        <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                          {key.replace(/([A-Z])/g, ' $1')}
                        </span>
                        <p className="font-semibold text-[#29271F] mt-0.5 break-words">
                          {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Status Transition Control */}
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2">
              <label className="block text-[11px] font-bold text-[#514A41] uppercase tracking-wider">
                Update Enquiry Pipeline Status
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_STATUSES.map((statusOpt) => (
                  <button
                    key={statusOpt}
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleUpdateStatus(statusOpt)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all disabled:opacity-50 ${
                      selectedEnquiry.status === statusOpt
                        ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                        : 'border border-[#DDD6CB] bg-[#FFFDFC] text-[#514A41] hover:bg-[#F2EEE7] hover:text-[#29271F]'
                    }`}
                  >
                    {statusOpt.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <span className="text-[#746B60]">
                Current Status: <StatusBadge status={selectedEnquiry.status} />
              </span>
              <div className="flex items-center gap-2">
                <NavLink
                  to="/quotations"
                  className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
                >
                  Create Quotation from Enquiry
                </NavLink>
                <button
                  type="button"
                  onClick={() => setSelectedEnquiry(null)}
                  className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
