import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Package as PackageIcon,
  Search,
  Filter,
  Calendar,
  Sparkles,
  ChevronRight,
  FileText,
  Clock,
  Compass,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { INITIAL_PACKAGES, PackageItem } from '../data/travel-data';

export const Packages: React.FC = () => {
  const [packages, setPackages] = useState<PackageItem[]>(INITIAL_PACKAGES);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'domestic' | 'international'>('all');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);

  const filteredPackages = packages.filter((pkg) => {
    const matchesSearch =
      pkg.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.identifier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.destinationName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || pkg.travelType === typeFilter;
    const matchesCollection = collectionFilter === 'all' || pkg.collection === collectionFilter;
    return matchesSearch && matchesType && matchesCollection;
  });

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header controls bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Curated Travel Packages
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              6 Verified in Database
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Handcrafted travel itineraries with starting pricing in INR, days/nights pacing, and inclusions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NavLink
            to="/itineraries"
            className="inline-flex items-center gap-2 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
          >
            <Calendar className="h-4 w-4 text-[#915C27]" />
            <span>Itinerary Timeline Explorer</span>
          </NavLink>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
          <input
            type="text"
            placeholder="Search by package name, identifier (ESC-CH-076), or destination..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-1 self-start sm:self-auto overflow-x-auto">
          <button
            onClick={() => setTypeFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              typeFilter === 'all'
                ? 'bg-[#29271F] text-[#FFFDFC] shadow-xs'
                : 'text-[#746B60] hover:text-[#29271F]'
            }`}
          >
            All Types (6)
          </button>
          <button
            onClick={() => setTypeFilter('international')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              typeFilter === 'international'
                ? 'bg-[#EAF0D8] text-[#3C451F] border border-[#D4DFB1]'
                : 'text-[#746B60] hover:text-[#29271F]'
            }`}
          >
            International (4)
          </button>
          <button
            onClick={() => setTypeFilter('domestic')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              typeFilter === 'domestic'
                ? 'bg-[#FBF6EF] text-[#915C27] border border-[#E8CDA9]'
                : 'text-[#746B60] hover:text-[#29271F]'
            }`}
          >
            Domestic (2)
          </button>
        </div>
      </div>

      {/* Package Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPackages.map((pkg) => (
          <div
            key={pkg.id}
            className="group rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-[#8E8476] hover:shadow-md flex flex-col justify-between"
          >
            <div>
              {/* Header tags */}
              <div className="p-4 pb-2 flex items-center justify-between">
                <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-[11px] font-bold text-[#915C27] border border-[#E8CDA9]">
                  {pkg.identifier}
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge variant={pkg.travelType === 'international' ? 'olive' : 'bronze'} size="sm">
                    {pkg.travelType}
                  </Badge>
                  <span className="rounded bg-[#F2EEE7] px-2 py-0.5 text-[10px] font-semibold text-[#514A41] uppercase border border-[#DDD6CB]">
                    {pkg.collection}
                  </span>
                </div>
              </div>

              {/* Title & Summary */}
              <div className="px-4 pb-3">
                <h3 className="text-base font-bold text-[#29271F] group-hover:text-[#915C27] transition-colors font-display">
                  {pkg.title}
                </h3>
                <p className="text-xs text-[#746B60] mt-1 line-clamp-2 leading-relaxed">
                  {pkg.summary}
                </p>
              </div>

              {/* Key metadata grid */}
              <div className="mx-4 mb-4 grid grid-cols-2 gap-2 rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-3 text-xs">
                <div>
                  <span className="text-[10px] text-[#746B60] uppercase tracking-wider font-semibold">Destination</span>
                  <p className="font-semibold text-[#29271F] mt-0.5">{pkg.destinationName}</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#746B60] uppercase tracking-wider font-semibold">Pacing</span>
                  <p className="font-semibold text-[#29271F] mt-0.5">{pkg.days} Days / {pkg.nights} Nights</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#746B60] uppercase tracking-wider font-semibold">Basis</span>
                  <p className="font-medium text-[#514A41] mt-0.5 capitalize">{pkg.priceBasis.replace('-', ' ')}</p>
                </div>
                <div>
                  <span className="text-[10px] text-[#746B60] uppercase tracking-wider font-semibold">Accommodation</span>
                  <p className="font-medium text-[#514A41] mt-0.5 capitalize">{pkg.accommodationCategory}</p>
                </div>
              </div>
            </div>

            {/* Bottom pricing & actions bar */}
            <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase tracking-wider font-semibold">Starting Price</span>
                <p className="text-lg font-extrabold text-[#915C27] font-display">
                  ₹{pkg.startingPrice.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                onClick={() => setSelectedPackage(pkg)}
                className="rounded-xl bg-[#FFFDFC] border border-[#8E8476] px-3.5 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#915C27] hover:text-[#FFFDFC] hover:border-[#915C27] transition-all shadow-2xs"
              >
                Inspect Plan
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Package Detail Modal */}
      {selectedPackage && (
        <Modal
          isOpen={!!selectedPackage}
          onClose={() => setSelectedPackage(null)}
          title={selectedPackage.title}
          subtitle={`${selectedPackage.identifier} • ${selectedPackage.days} Days / ${selectedPackage.nights} Nights • ${selectedPackage.destinationName}`}
          maxWidth="3xl"
        >
          <div className="space-y-5 text-xs text-[#29271F]">
            {/* Quick Pricing & Pacing Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Starting Price</span>
                <p className="text-base font-extrabold text-[#915C27] mt-0.5 font-display">
                  ₹{selectedPackage.startingPrice.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Basis</span>
                <p className="font-semibold text-[#29271F] capitalize mt-0.5">{selectedPackage.priceBasis.replace('-', ' ')}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Accommodation</span>
                <p className="font-semibold text-[#29271F] capitalize mt-0.5">{selectedPackage.accommodationCategory}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Status</span>
                <div className="mt-0.5"><StatusBadge status={selectedPackage.status} /></div>
              </div>
            </div>

            {/* Summary */}
            <div>
              <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                Package Summary
              </h4>
              <p className="text-[#514A41] leading-relaxed bg-[#FAF8F4] p-3.5 rounded-xl border border-[#DDD6CB]">
                {selectedPackage.summary}
              </p>
            </div>

            {/* Highlights */}
            <div>
              <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-2">
                Trip Highlights
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {selectedPackage.highlights.map((h) => (
                  <div key={h.id} className="rounded-lg bg-[#FBF6EF] border border-[#E8CDA9] p-2 text-[#915C27] font-semibold">
                    ★ {h.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Inclusions & Exclusions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#D4DFB1] bg-[#F6F8EF] p-4">
                <div className="flex items-center gap-2 mb-2 text-[#505C28] font-bold text-xs uppercase tracking-wider">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Inclusions</span>
                </div>
                <ul className="space-y-1.5 text-[#3C451F]">
                  {selectedPackage.inclusions.map((inc) => (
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
                  <span>Exclusions</span>
                </div>
                <ul className="space-y-1.5 text-[#593718]">
                  {selectedPackage.exclusions.map((exc) => (
                    <li key={exc.id} className="flex items-start gap-2">
                      <span className="text-[#A33E32] font-bold">•</span>
                      <span>{exc.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Accommodation Pacing */}
            {selectedPackage.accommodation.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-2">
                  Hotels & Room Categories
                </h4>
                <div className="space-y-2">
                  {selectedPackage.accommodation.map((acc) => (
                    <div key={acc.id} className="flex items-center justify-between rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3">
                      <div>
                        <p className="font-bold text-[#29271F]">{acc.name}</p>
                        <p className="text-[11px] text-[#746B60]">{acc.room} • {acc.category}</p>
                      </div>
                      <span className="rounded bg-[#F2EEE7] px-2 py-1 font-bold text-[#29271F] border border-[#DDD6CB]">
                        {acc.nights} Nights
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions Footer */}
            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <NavLink
                to="/itineraries"
                className="flex items-center gap-1.5 text-xs text-[#915C27] hover:text-[#74481E] font-bold"
              >
                <span>Open Full Day-by-Day Timeline</span>
                <ChevronRight className="h-4 w-4" />
              </NavLink>

              <div className="flex items-center gap-2">
                <NavLink
                  to="/quotations"
                  className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors"
                >
                  Create Quotation for Client
                </NavLink>
                <button
                  onClick={() => setSelectedPackage(null)}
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
  );
};
