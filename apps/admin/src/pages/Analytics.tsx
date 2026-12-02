import React from 'react';
import {
  BarChart3,
  TrendingUp,
  MapPin,
  Compass,
  PieChart,
  Calendar,
  Users,
  Award,
  ArrowUpRight,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { Badge } from '../components/ui/Badge';

export const Analytics: React.FC = () => {
  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Travel Portfolio & Demand Analytics
            </h2>
            <span className="rounded bg-[#EAF0D8] px-2 py-0.5 text-xs font-semibold text-[#3C451F] border border-[#D4DFB1]">
              Operational Insights
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Destination popularity indices, travel type distribution, inquiry conversion ratios and seasonal demand.
          </p>
        </div>
      </div>

      {/* Top metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Portfolio Distribution"
          value="50% / 50%"
          subtitle="6 Domestic / 6 Int."
          icon={Compass}
          accentColor="bronze"
          isSample={false}
          trend={{ value: '12 Total', isPositive: true, label: 'Balanced offerings' }}
        />
        <StatCard
          title="Average Quote Value"
          value="₹3,67,540"
          subtitle="Itemized Estimates"
          icon={TrendingUp}
          accentColor="olive"
          isSample={true}
          trend={{ value: '+14.2%', isPositive: true, label: 'High-value rail/villas' }}
        />
        <StatCard
          title="Lead Conversion Rate"
          value="68.5%"
          subtitle="Enquiry to Proposal"
          icon={Award}
          accentColor="teal"
          isSample={true}
          trend={{ value: 'Above benchmark', isPositive: true, label: 'Bespoke consultation' }}
        />
        <StatCard
          title="Client Repeat Ratio"
          value="42.0%"
          subtitle="Past Travelers"
          icon={Users}
          accentColor="amber"
          isSample={true}
          trend={{ value: 'Strong retention', isPositive: true, label: 'South India clientele' }}
        />
      </div>

      {/* Chart Grids - Chart A Bronze #915C27, Chart B Olive #647332 per Section 04 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Destination Demand Index */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Top Requested Destinations (Enquiry Share)
              </h3>
              <p className="text-xs text-[#746B60]">Share of customer travel requests</p>
            </div>
            <span className="rounded bg-[#F2EEE7] px-2 py-0.5 text-[10px] text-[#746B60] border border-[#DDD6CB]">
              Chart A • Journey Bronze
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#29271F]">Switzerland (Scenic Alpine Rail)</span>
                <span className="font-bold text-[#915C27]">32%</span>
              </div>
              <div className="h-2 rounded-full bg-[#F2EEE7] overflow-hidden">
                <div className="h-full rounded-full bg-[#915C27] w-[32%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#29271F]">Bali (Romantic Pool Villas)</span>
                <span className="font-bold text-[#915C27]">24%</span>
              </div>
              <div className="h-2 rounded-full bg-[#F2EEE7] overflow-hidden">
                <div className="h-full rounded-full bg-[#915C27] w-[24%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#29271F]">Dubai (Skyline & Luxury Desert)</span>
                <span className="font-bold text-[#915C27]">18%</span>
              </div>
              <div className="h-2 rounded-full bg-[#F2EEE7] overflow-hidden">
                <div className="h-full rounded-full bg-[#915C27] w-[18%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#29271F]">Kashmir (Dal Lake Houseboats)</span>
                <span className="font-bold text-[#915C27]">14%</span>
              </div>
              <div className="h-2 rounded-full bg-[#F2EEE7] overflow-hidden">
                <div className="h-full rounded-full bg-[#915C27] w-[14%]" />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-[#29271F]">Kerala & Thailand</span>
                <span className="font-bold text-[#915C27]">12%</span>
              </div>
              <div className="h-2 rounded-full bg-[#F2EEE7] overflow-hidden">
                <div className="h-full rounded-full bg-[#915C27] w-[12%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Collection Popularity - Chart B Olive #647332 */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Travel Style & Collection Demand
              </h3>
              <p className="text-xs text-[#746B60]">Preference breakdown across traveler demographics</p>
            </div>
            <span className="rounded bg-[#F2EEE7] px-2 py-0.5 text-[10px] text-[#746B60] border border-[#DDD6CB]">
              Chart B • Botanical Olive
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-[#D4DFB1] bg-[#F6F8EF] p-4 space-y-1">
              <span className="text-[10px] text-[#505C28] uppercase font-bold">Romance & Honeymoon</span>
              <p className="text-2xl font-bold text-[#3C451F] font-display">38%</p>
              <p className="text-[11px] text-[#505C28]">Bali, Maldives, Switzerland</p>
            </div>
            <div className="rounded-2xl border border-[#D4DFB1] bg-[#F6F8EF] p-4 space-y-1">
              <span className="text-[10px] text-[#505C28] uppercase font-bold">Scenic Exploration</span>
              <p className="text-2xl font-bold text-[#3C451F] font-display">28%</p>
              <p className="text-[11px] text-[#505C28]">Swiss Alps, Kashmir, Nilgiris</p>
            </div>
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-1">
              <span className="text-[10px] text-[#746B60] uppercase font-bold">Luxury City Stays</span>
              <p className="text-2xl font-bold text-[#29271F] font-display">20%</p>
              <p className="text-[11px] text-[#746B60]">Dubai Marina, Singapore</p>
            </div>
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-1">
              <span className="text-[10px] text-[#746B60] uppercase font-bold">Coastal & Island</span>
              <p className="text-2xl font-bold text-[#29271F] font-display">14%</p>
              <p className="text-[11px] text-[#746B60]">Phuket, Krabi, Goa, Kerala</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
