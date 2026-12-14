import React, { useCallback, useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError, customersApi, type ApiCustomer } from '../lib/api'
import { ENABLE_QUOTATIONS } from '../config/features'
import { StatusBadge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'

export const Customers: React.FC = () => {
  const { hasPermission } = useAuth()
  const canExport = hasPermission('customers', 'export')
  const [customers, setCustomers] = useState<ApiCustomer[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<ApiCustomer | null>(null)

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await customersApi.list({
        search: searchTerm.trim() || undefined,
        page,
        limit: 24,
      })
      setCustomers(res.customers)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }, [searchTerm, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers()
    }, 180)
    return () => clearTimeout(timer)
  }, [loadCustomers])

  const openCustomerModal = async (cust: ApiCustomer) => {
    setSelectedCustomer(cust)
    try {
      const res = await customersApi.get(cust.id)
      setSelectedCustomer(res.customer)
    } catch {
      // Keep list summary visible if detail fetch fails
    }
  }

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Customer Directory
            </h2>
            <span className="rounded bg-[#EAF0D8] px-2 py-0.5 text-xs font-semibold text-[#3C451F] border border-[#D4DFB1]">
              {total} Client Profiles
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Client profiles created from inbound enquiries, with travel style preferences and enquiry history.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {canExport && (
            <a
              href={customersApi.exportUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#FAF8F4] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </a>
          )}
          <button
            type="button"
            onClick={loadCustomers}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#FAF8F4] transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] px-4 py-3 text-xs font-semibold text-[#8F3526]">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
        <input
          type="text"
          placeholder="Search customers by name, email, phone, city or country..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value)
            setPage(1)
          }}
          className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
        />
      </div>

      {/* Customers Grid */}
      {loading && customers.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] py-12 text-center text-xs text-[#746B60]">
          Loading customer directory from PostgreSQL...
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] py-12 text-center text-xs">
          <Users className="mx-auto h-7 w-7 text-[#BDB3A5] mb-2" />
          <p className="font-semibold text-[#29271F]">No customer profiles found</p>
          <p className="text-[11px] text-[#746B60] mt-1">
            {searchTerm
              ? 'Try adjusting your search query.'
              : 'Customer profiles are created automatically when visitors submit enquiries.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((cust) => {
            const locationLabel = [cust.city, cust.country].filter(Boolean).join(', ') || 'India'
            return (
              <div
                key={cust.id}
                onClick={() => openCustomerModal(cust)}
                className="group cursor-pointer rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 transition-all hover:border-[#8E8476] hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#915C27] text-sm font-bold text-[#FFFDFC]">
                        {cust.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-[#29271F] text-sm group-hover:text-[#915C27] transition-colors font-display">
                          {cust.name}
                        </h3>
                        <p className="text-xs text-[#746B60] flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-[#8E8476]" />
                          {locationLabel}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Contact strip */}
                  <div className="space-y-1 text-xs text-[#514A41] border-t border-[#E8E2D8] pt-3 mb-3">
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[#8E8476]" />
                      <span>{cust.phone || '—'}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 text-[#8E8476]" />
                      <span className="truncate">{cust.email || '—'}</span>
                    </p>
                  </div>

                  {/* Preferences tags */}
                  {cust.preferences.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {cust.preferences.map((p, idx) => (
                        <span
                          key={idx}
                          className="rounded bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium text-[#514A41] border border-[#DDD6CB]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom history counter */}
                <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] -mx-5 -mb-5 px-5 py-2.5 flex items-center justify-between text-[11px] text-[#746B60] rounded-b-2xl">
                  <span className="flex items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5 text-[#915C27]" />
                    {cust.totalEnquiries} Enquiries
                    {ENABLE_QUOTATIONS ? ` • ${cust.totalQuotations} Quotes` : ''}
                  </span>
                  <span className="text-[#915C27] font-semibold group-hover:underline">
                    View Profile →
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {total > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] px-4 py-3 text-xs text-[#746B60]">
          <span>
            Showing <strong className="text-[#29271F]">{customers.length}</strong> of{' '}
            <strong className="text-[#29271F]">{total}</strong> customers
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

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <Modal
          isOpen={!!selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          title={selectedCustomer.name}
          subtitle={`Client from ${
            [selectedCustomer.city, selectedCustomer.country].filter(Boolean).join(', ') || 'India'
          }`}
          maxWidth="2xl"
        >
          <div className="space-y-4 text-xs text-[#29271F]">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Phone</span>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {selectedCustomer.phone || '—'}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Email</span>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {selectedCustomer.email || '—'}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Location</span>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {[selectedCustomer.city, selectedCustomer.country].filter(Boolean).join(', ') ||
                    'India'}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">
                  {ENABLE_QUOTATIONS ? 'Enquiries / Quotes' : 'Enquiries'}
                </span>
                <p className="font-semibold text-[#915C27] mt-0.5">
                  {selectedCustomer.totalEnquiries} Enquiries
                  {ENABLE_QUOTATIONS ? ` • ${selectedCustomer.totalQuotations} Quotes` : ''}
                </p>
              </div>
            </div>

            {selectedCustomer.preferences.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                  Travel Style &amp; Preferences
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCustomer.preferences.map((p, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg bg-[#EAF0D8] border border-[#D4DFB1] px-3 py-1 text-xs text-[#3C451F] font-semibold"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedCustomer.recentEnquiries && selectedCustomer.recentEnquiries.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                  Recent Enquiries
                </h4>
                <div className="divide-y divide-[#E8E2D8] rounded-xl border border-[#DDD6CB] bg-[#FAF8F4]">
                  {selectedCustomer.recentEnquiries.map((re) => (
                    <div key={re.id} className="flex items-center justify-between px-3.5 py-2.5">
                      <div>
                        <p className="font-semibold text-[#29271F]">
                          {re.packageName || re.destination || `${re.type} enquiry`}
                        </p>
                        <p className="text-[11px] text-[#746B60]">
                          {new Date(re.createdAt).toLocaleDateString()} ·{' '}
                          {re.preferredDate || 'Flexible dates'}
                        </p>
                      </div>
                      <StatusBadge status={re.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedCustomer.internalNotes && (
              <div>
                <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                  Internal Consultation Notes
                </h4>
                <p className="text-[#514A41] leading-relaxed bg-[#FAF8F4] p-3.5 rounded-xl border border-[#DDD6CB]">
                  &ldquo;{selectedCustomer.internalNotes}&rdquo;
                </p>
              </div>
            )}

            <div className="flex justify-end border-t border-[#E8E2D8] pt-4">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
