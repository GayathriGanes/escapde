import React from 'react'
import { CheckCircle2, ChevronRight, XCircle } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { ApiPackage } from '../../lib/api'
import { StatusBadge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { RichTextContent } from '../ui/RichTextContent'

interface PackageDetailsModalProps {
  pkg: ApiPackage | null
  onClose: () => void
  onEdit: (pkg: ApiPackage) => void
  onPreview: (pkg: ApiPackage) => void
}

export const PackageDetailsModal: React.FC<PackageDetailsModalProps> = ({
  pkg,
  onClose,
  onEdit,
  onPreview,
}) => {
  if (!pkg) return null

  return (
    <Modal
      isOpen={!!pkg}
      onClose={onClose}
      title={pkg.title}
      subtitle={`${pkg.identifier} • ${pkg.days} Days / ${pkg.nights} Nights • ${pkg.destinationName}`}
      maxWidth="3xl"
    >
      <div className="space-y-5 text-xs text-[#29271F]">
        {/* Quick Pricing & Pacing Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
          <div>
            <span className="text-[10px] text-[#746B60] uppercase font-semibold">Starting Price</span>
            <p className="text-base font-extrabold text-[#915C27] mt-0.5 font-display">
              ₹{pkg.startingPrice.toLocaleString('en-IN')}
            </p>
            <span className="text-[10px] font-semibold text-[#505C28]">
              {pkg.showPrice ? 'Shown on website' : 'Hidden on website'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#746B60] uppercase font-semibold">Basis</span>
            <p className="font-semibold text-[#29271F] capitalize mt-0.5">
              {pkg.priceBasis.replace('-', ' ')}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-[#746B60] uppercase font-semibold">Accommodation</span>
            <p className="font-semibold text-[#29271F] capitalize mt-0.5">
              {pkg.accommodationCategory}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-[#746B60] uppercase font-semibold">Status</span>
            <div className="mt-0.5">
              <StatusBadge status={pkg.status} />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div>
          <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
            Package Summary
          </h4>
          <div className="text-[#514A41] leading-relaxed bg-[#FAF8F4] p-3.5 rounded-xl border border-[#DDD6CB]">
            <RichTextContent value={pkg.summary} emptyFallback="No summary added yet." />
          </div>
        </div>

        {/* Highlights */}
        {pkg.highlights.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-2">
              Trip Highlights
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {pkg.highlights.map((h) => (
                <div
                  key={h.id}
                  className="rounded-lg bg-[#FBF6EF] border border-[#E8CDA9] p-2 text-[#915C27] font-semibold"
                >
                  ★ {h.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Inclusions & Exclusions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#D4DFB1] bg-[#F6F8EF] p-4">
            <div className="flex items-center gap-2 mb-2 text-[#505C28] font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4" />
              <span>Inclusions ({pkg.inclusions.length})</span>
            </div>
            <ul className="space-y-1.5 text-[#3C451F]">
              {pkg.inclusions.map((inc) => (
                <li key={inc.id} className="flex items-start gap-2">
                  <span className="text-[#647332] font-bold">•</span>
                  <span>{inc.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] p-4">
            <div className="flex items-center gap-2 mb-2 text-[#A33E32] font-bold text-xs uppercase tracking-wider">
              <XCircle className="h-4 w-4" />
              <span>Exclusions ({pkg.exclusions.length})</span>
            </div>
            <ul className="space-y-1.5 text-[#593718]">
              {pkg.exclusions.map((exc) => (
                <li key={exc.id} className="flex items-start gap-2">
                  <span className="text-[#A33E32] font-bold">•</span>
                  <span>{exc.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Accommodation Pacing */}
        {pkg.accommodation.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-2">
              Hotels & Room Categories
            </h4>
            {pkg.accommodation.length > 0 && (
              <div className="space-y-2">
                {pkg.accommodation.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3"
                  >
                    <div>
                      <p className="font-bold text-[#29271F]">{acc.name}</p>
                      <p className="text-[11px] text-[#746B60]">
                        {acc.room} • {acc.category}
                      </p>
                    </div>
                    <span className="rounded bg-[#F2EEE7] px-2 py-1 font-bold text-[#29271F] border border-[#DDD6CB]">
                      {acc.nights} Nights
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Custom Sections & Section Visibility Summary */}
        {(pkg.packageSections || []).filter((s) => s.sectionType === 'custom').length > 0 && (
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider">
              Custom Package Sections
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(pkg.packageSections || [])
                .filter((s) => s.sectionType === 'custom')
                .map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#29271F]">{sec.title}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          sec.visible
                            ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
                            : 'border-[#E8CDA9] bg-[#FAF3E4] text-[#82520F]'
                        }`}
                      >
                        {sec.visible ? 'Visible on Website' : 'Hidden on Website'}
                      </span>
                    </div>
                    {sec.points.length > 0 ? (
                      <ul className="space-y-1 text-[#514A41]">
                        {sec.points.map((pt) => (
                          <li key={pt.id}>• {pt.text}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-[#746B60] italic">No points added.</p>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Actions Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E2D8] pt-4">
          <NavLink
            to={`/itineraries?packageId=${encodeURIComponent(pkg.id)}`}
            className="flex items-center gap-1.5 text-xs text-[#915C27] hover:text-[#74481E] font-bold"
          >
            <span>Open Day-by-Day Itinerary ({pkg.itinerary.length} Days)</span>
            <ChevronRight className="h-4 w-4" />
          </NavLink>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose()
                onPreview(pkg)
              }}
              className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Preview Public Page
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(pkg)
              }}
              className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E]"
            >
              Edit Package
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
