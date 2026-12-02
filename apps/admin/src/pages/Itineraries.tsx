import React, { useState } from 'react';
import {
  CalendarDays,
  Compass,
  MapPin,
  Clock,
  Car,
  Utensils,
  Building,
  CheckCircle2,
  ChevronRight,
  Share2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { INITIAL_PACKAGES, PackageItem } from '../data/travel-data';

export const Itineraries: React.FC = () => {
  const [selectedPackageId, setSelectedPackageId] = useState<string>(INITIAL_PACKAGES[0].id);

  const currentPackage = INITIAL_PACKAGES.find((p) => p.id === selectedPackageId) || INITIAL_PACKAGES[0];

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Itinerary Timeline Explorer
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              Day-by-Day Precision
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Interactive daily schedules, sightseeing stops, transfers, meals and accommodation pacing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
          >
            <Printer className="h-3.5 w-3.5 text-[#915C27]" />
            <span>Print Itinerary</span>
          </button>
        </div>
      </div>

      {/* Package Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {INITIAL_PACKAGES.map((pkg) => (
          <button
            key={pkg.id}
            onClick={() => setSelectedPackageId(pkg.id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              selectedPackageId === pkg.id
                ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                : 'border border-[#DDD6CB] bg-[#FFFDFC] text-[#514A41] hover:border-[#8E8476] hover:text-[#29271F]'
            }`}
          >
            <span>{pkg.title}</span>
            <span className={`rounded px-1.5 py-0.2 text-[10px] ${selectedPackageId === pkg.id ? 'bg-[#74481E] text-[#FFFDFC]' : 'bg-[#F2EEE7] text-[#746B60]'}`}>
              {pkg.days}D
            </span>
          </button>
        ))}
      </div>

      {/* Active Package Banner */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E2D8] pb-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-xs font-bold text-[#915C27] border border-[#E8CDA9]">
                {currentPackage.identifier}
              </span>
              <Badge variant={currentPackage.travelType === 'international' ? 'olive' : 'bronze'} size="sm">
                {currentPackage.travelType}
              </Badge>
              <span className="text-xs text-[#746B60]">
                Destination: <strong className="text-[#29271F]">{currentPackage.destinationName}</strong>
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#29271F] font-display mt-1">
              {currentPackage.title}
            </h3>
            <p className="text-xs text-[#746B60] mt-0.5">
              {currentPackage.summary}
            </p>
          </div>

          <div className="text-right sm:border-l sm:border-[#E8E2D8] sm:pl-6">
            <span className="text-[11px] text-[#746B60]">Starting from</span>
            <p className="text-xl font-extrabold text-[#915C27] font-display">
              ₹{currentPackage.startingPrice.toLocaleString('en-IN')}
            </p>
            <span className="text-[10px] text-[#746B60] font-medium">{currentPackage.days} Days / {currentPackage.nights} Nights</span>
          </div>
        </div>

        {/* Timeline representation */}
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#DDD6CB]">
          {currentPackage.itinerary.map((day) => (
            <div key={day.id} className="relative group">
              {/* Day marker pin */}
              <div className="absolute -left-6 sm:-left-8 top-1 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-[#915C27] text-[#FFFDFC] font-bold text-[10px] sm:text-xs shadow-xs">
                {day.day}
              </div>

              {/* Day card */}
              <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 sm:p-5 transition-all group-hover:border-[#8E8476] group-hover:bg-[#FFFDFC]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3 mb-3">
                  <div>
                    <span className="text-[11px] font-bold text-[#915C27] uppercase tracking-wider">
                      Day {day.day}
                    </span>
                    <h4 className="text-base font-bold text-[#29271F] font-display">
                      {day.title}
                    </h4>
                    <span className="text-xs text-[#746B60] flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 text-[#8E8476]" />
                      {day.location}
                    </span>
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
                  </div>
                </div>

                {/* Day description */}
                <p className="text-xs sm:text-sm text-[#514A41] leading-relaxed">
                  {day.description}
                </p>

                {/* Activities listed */}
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

                {/* Accommodation note */}
                {day.accommodation && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-[#514A41] bg-[#F2EEE7] p-2.5 rounded-lg border border-[#DDD6CB]">
                    <Building className="h-3.5 w-3.5 text-[#915C27] shrink-0" />
                    <span>Overnight: <strong className="text-[#29271F]">{day.accommodation}</strong></span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
