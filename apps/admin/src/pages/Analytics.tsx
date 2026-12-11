import React from 'react';
import {
  TrendingUp,
  Compass,
  Users,
  Award,
  Info,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { ENABLE_QUOTATIONS } from '../config/features';
import { useAdminStats } from '../context/AdminStatsContext';

export const Analytics: React.FC = () => {
  const { summary, loading } = useAdminStats();
  const destTotal = summary?.destinations.total ?? 0;
  const domesticCount = summary?.destinations.domestic ?? 0;
  const internationalCount = summary?.destinations.international ?? 0;
  const domesticPct = destTotal > 0 ? Math.round((domesticCount / destTotal) * 100) : 0;
  const internationalPct = destTotal > 0 ? 100 - domesticPct : 0;

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Travel Portfolio & Demand Analytics
            </h2>
            <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-xs font-semibold text-[#82520F] border border-[#E8CDA9]">
              Partial Live Data • Sample Charts Marked
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Live portfolio distribution alongside clearly labeled illustrative demand previews.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#E8CDA9] bg-[#FAF3E4]/70 px-4 py-3 text-xs text-[#6B4610]">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#82520F]" />
        <p>
          <span className="font-semibold">Live vs. Sample Notice:</span> Portfolio Distribution is loaded live from PostgreSQL. Cards and charts badged as <span className="font-semibold">Sample Data</span> display illustrative placeholder benchmarks, not live enquiry or booking transactions.
        </p>
      </div>

      {/* Top metrics */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
          ENABLE_QUOTATIONS ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        }`}
      >
        <StatCard
          title="Portfolio Distribution"
          value={loading && !summary ? '...' : `${domesticPct}% / ${internationalPct}%`}
          subtitle={
            loading && !summary
              ? 'Loading...'
              : `${domesticCount} Domestic / ${internationalCount} Int.`
          }
          icon={Compass}
          accentColor="bronze"
          isSample={false}
          trend={{
            value: loading && !summary ? '—' : `${destTotal} Total`,
            isPositive: true,
            label: 'Live PostgreSQL portfolio',
          }}
        />
        {ENABLE_QUOTATIONS && (
          <StatCard
            title="Average Quote Value"
            value="₹3,67,540"
            subtitle="Illustrative estimate"
            icon={TrendingUp}
            accentColor="olive"
            isSample={true}
            trend={{ value: 'Sample figure', isPositive: false, label: 'Not live transactional data' }}
          />
        )}
        <StatCard
          title="Lead Conversion Rate"
          value="68.5%"
          subtitle="Illustrative benchmark"
          icon={Award}
          accentColor="teal"
          isSample={true}
          trend={{ value: 'Sample figure', isPositive: false, label: 'Illustrative preview only' }}
        />
        <StatCard
          title="Client Repeat Ratio"
          value="42.0%"
          subtitle="Illustrative benchmark"
          icon={Users}
          accentColor="amber"
          isSample={true}
          trend={{ value: 'Sample figure', isPositive: false, label: 'Illustrative preview only' }}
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
              <p className="text-xs text-[#746B60]">Illustrative share preview (not connected to live enquiries)</p>
            </div>
            <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-[10px] font-semibold text-[#82520F] border border-[#E8CDA9]">
              Sample Data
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
              <p className="text-xs text-[#746B60]">Illustrative preference breakdown (not connected to live bookings)</p>
            </div>
            <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-[10px] font-semibold text-[#82520F] border border-[#E8CDA9]">
              Sample Data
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
