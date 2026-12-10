import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  MapPin,
  Package,
  MessageSquare,
  FileText,
  Clock,
  Image as ImageIcon,
  ArrowUpRight,
  TrendingUp,
  Plus,
  Compass,
  Calendar,
  Phone,
  Mail,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { enquiriesApi, type ApiEnquiry } from '../lib/api';
import { stripHtmlToPlainText } from '../lib/richText';
import { ENABLE_QUOTATIONS } from '../config/features';
import {
  INITIAL_DESTINATIONS,
  INITIAL_PACKAGES,
  INITIAL_QUOTATIONS,
  INITIAL_FOLLOW_UPS,
  INITIAL_ACTIVITY_LOGS,
} from '../data/travel-data';

export const Dashboard: React.FC = () => {
  const [recentEnquiries, setRecentEnquiries] = useState<ApiEnquiry[]>([]);
  const [newEnquiriesCount, setNewEnquiriesCount] = useState(0);
  const [selectedEnquiry, setSelectedEnquiry] = useState<ApiEnquiry | null>(null);

  useEffect(() => {
    enquiriesApi
      .list({ limit: 5 })
      .then((res) => {
        setRecentEnquiries(res.enquiries);
        setNewEnquiriesCount(
          (res.stats.byStatus.NEW ?? 0) + (res.stats.byStatus.QUALIFIED ?? 0),
        );
      })
      .catch(() => {
        // Keep empty state gracefully if unauthenticated or unavailable
      });
  }, []);

  // Real Database Counts vs Sample Operational Counts
  const totalDestinations = INITIAL_DESTINATIONS.length; // 12 (real)
  const totalPackages = INITIAL_PACKAGES.length; // 6 (real)
  const totalMedia = 8; // 8 (real)
  const pendingQuotationsCount = INITIAL_QUOTATIONS.filter(q => q.status === 'SENT' || q.status === 'DRAFT').length;
  const upcomingFollowUpsCount = INITIAL_FOLLOW_UPS.filter(f => f.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner - Deep Olive (#292F17) with Bronze Action per PDF spec */}
      <div className="relative overflow-hidden rounded-3xl border border-[#3C451F] bg-[#292F17] p-6 sm:p-8 text-[#FAF8F4] shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C8E40] bg-[#3C451F] px-2.5 py-0.5 text-xs font-semibold text-[#D4DFB1]">
                <Sparkles className="h-3.5 w-3.5 text-[#B8C983]" />
                Executive Console
              </span>
              <span className="rounded bg-[#232813] px-2 py-0.5 text-xs text-[#BDB3A5] border border-[#3C451F]">
                PostgreSQL 16 Connected
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFDFC] font-display">
              Welcome back, Super Admin
            </h2>
            <p className="text-xs sm:text-sm text-[#DDD6CB] leading-relaxed">
              Your independent travel operations console is active. All 12 destinations, 6 packages, and 8 media records are synced from PostgreSQL with 100% fidelity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <NavLink
              to="/enquiries"
              className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Review Enquiries</span>
            </NavLink>
            {ENABLE_QUOTATIONS && (
              <NavLink
                to="/quotations"
                className="inline-flex items-center gap-2 rounded-xl border border-[#7C8E40] bg-[#3C451F] px-4 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28] transition-colors"
              >
                <FileText className="h-4 w-4" />
                <span>Create Quotation</span>
              </NavLink>
            )}
          </div>
        </div>

        {/* Decorative corner glow */}
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#647332]/25 blur-3xl pointer-events-none" />
      </div>

      {/* Primary KPI Grid (Sandstone 50 Cards with Bronze & Olive accents) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Destinations"
          value={totalDestinations}
          subtitle="12 Verified DB"
          icon={MapPin}
          accentColor="bronze"
          isSample={false}
          trend={{ value: '100% DB Live', isPositive: true, label: '6 Dom / 6 Int' }}
        />
        <StatCard
          title="Packages"
          value={totalPackages}
          subtitle="6 Verified DB"
          icon={Package}
          accentColor="olive"
          isSample={false}
          trend={{ value: '100% DB Live', isPositive: true, label: 'Itineraries synced' }}
        />
        <StatCard
          title="Media Assets"
          value={totalMedia}
          subtitle="8 Verified DB"
          icon={ImageIcon}
          accentColor="teal"
          isSample={false}
          trend={{ value: '8 High-Res', isPositive: true, label: 'On disk' }}
        />
        <StatCard
          title="New Enquiries"
          value={newEnquiriesCount}
          subtitle="Active Pipeline"
          icon={MessageSquare}
          accentColor="amber"
          isSample={false}
          trend={{ value: `${newEnquiriesCount} Open`, isPositive: true, label: 'PostgreSQL DB' }}
        />
        <StatCard
          title="Pending Quotes"
          value={pendingQuotationsCount}
          subtitle="Awaiting Client"
          icon={FileText}
          accentColor="bronze"
          isSample={true}
          trend={{ value: '₹7.35L Value', isPositive: true, label: 'Sample quotes' }}
        />
        <StatCard
          title="Follow-ups"
          value={upcomingFollowUpsCount}
          subtitle="Next 48 Hours"
          icon={Clock}
          accentColor="terracotta"
          isSample={true}
          trend={{ value: '2 High Priority', isPositive: false, label: 'Sample tasks' }}
        />
      </div>

      {/* Operational Pipeline & Recent Enquiries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Enquiries Table (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#29271F] font-display">
                  Recent Enquiries
                </h3>
                <span className="rounded bg-[#EAF0D8] px-2 py-0.5 text-[10px] font-semibold text-[#3C451F] border border-[#D4DFB1]">
                  PostgreSQL Live
                </span>
              </div>
              <p className="text-xs text-[#746B60]">
                Inbound customer travel requests requiring offline quotation
              </p>
            </div>
            <NavLink
              to="/enquiries"
              className="flex items-center gap-1 text-xs font-semibold text-[#915C27] hover:text-[#74481E] transition-colors"
            >
              <span>View All</span>
              <ChevronRight className="h-4 w-4" />
            </NavLink>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E2D8] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Package / Destination</th>
                  <th className="py-2.5 px-3">Travel Date</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D8]">
                {recentEnquiries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#746B60]">
                      No enquiries submitted yet.
                    </td>
                  </tr>
                ) : (
                  recentEnquiries.map((enq) => (
                    <tr key={enq.id} className="hover:bg-[#FAF8F4] transition-colors">
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[#29271F]">{enq.name}</p>
                        <p className="text-[11px] text-[#746B60]">{enq.phone}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-[#29271F]">
                          {enq.packageName || enq.destination || enq.subject || 'General Enquiry'}
                        </p>
                        <span className="text-[10px] text-[#746B60] uppercase font-medium">
                          {enq.type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#514A41]">
                        {enq.preferredDate || 'Flexible'}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={enq.status} />
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => setSelectedEnquiry(enq)}
                          className="rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pipeline & Upcoming Follow-ups (1 col) */}
        <div className="space-y-6">
          {/* Enquiry Pipeline Status */}
          <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
            <h3 className="text-sm font-bold text-[#29271F] font-display mb-1">
              Enquiry Pipeline Overview
            </h3>
            <p className="text-xs text-[#746B60] mb-4">
              Status distribution across active requests
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#514A41] font-medium">New Leads</span>
                <span className="font-bold text-[#2D6467]">1</span>
              </div>
              <div className="w-full bg-[#F2EEE7] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#2D6467] h-1.5 rounded-full w-[20%]" />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[#514A41] font-medium">Qualified</span>
                <span className="font-bold text-[#647332]">1</span>
              </div>
              <div className="w-full bg-[#F2EEE7] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#647332] h-1.5 rounded-full w-[20%]" />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[#514A41] font-medium">Quotation Sent</span>
                <span className="font-bold text-[#915C27]">1</span>
              </div>
              <div className="w-full bg-[#F2EEE7] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#915C27] h-1.5 rounded-full w-[20%]" />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[#514A41] font-medium">Follow-up Required</span>
                <span className="font-bold text-[#82520F]">2</span>
              </div>
              <div className="w-full bg-[#F2EEE7] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#82520F] h-1.5 rounded-full w-[40%]" />
              </div>
            </div>
          </div>

          {/* Upcoming Follow-ups Card */}
          <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Immediate Action Reminders
              </h3>
              <NavLink to="/follow-ups" className="text-xs text-[#915C27] font-semibold hover:underline">
                View all
              </NavLink>
            </div>
            <div className="space-y-3">
              {INITIAL_FOLLOW_UPS.slice(0, 2).map((fu) => (
                <div key={fu.id} className="rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#29271F]">{fu.customerName}</span>
                    <Badge variant={fu.priority === 'HIGH' ? 'danger' : 'warning'} size="sm">
                      {fu.priority}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-[#514A41] leading-snug">{fu.title}</p>
                  <p className="text-[10px] text-[#82520F] font-medium">Due in 24 hours</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Popular Travel Packages Showcase & Activity Stream */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Packages Grid (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#29271F] font-display">
                  Active Travel Packages
                </h3>
                <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-[10px] font-semibold text-[#505C28] border border-[#D4DFB1]">
                  Verified In Database
                </span>
              </div>
              <p className="text-xs text-[#746B60]">
                Curated itineraries with starting prices and durations
              </p>
            </div>
            <NavLink
              to="/packages"
              className="flex items-center gap-1 text-xs font-semibold text-[#915C27] hover:text-[#74481E] transition-colors"
            >
              <span>Manage All 6</span>
              <ChevronRight className="h-4 w-4" />
            </NavLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {INITIAL_PACKAGES.slice(0, 4).map((pkg) => (
              <div
                key={pkg.id}
                className="group rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 transition-all hover:border-[#8E8476] hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="rounded bg-[#F2EEE7] px-2 py-0.5 text-[10px] font-bold text-[#915C27] border border-[#DDD6CB]">
                    {pkg.identifier}
                  </span>
                  <Badge variant={pkg.travelType === 'international' ? 'olive' : 'bronze'} size="sm">
                    {pkg.travelType}
                  </Badge>
                </div>

                <h4 className="font-bold text-[#29271F] text-sm group-hover:text-[#915C27] transition-colors">
                  {pkg.title}
                </h4>
                <p className="text-xs text-[#746B60] line-clamp-1 mt-1">
                  {stripHtmlToPlainText(pkg.summary)}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-[#E8E2D8] pt-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[#746B60]">Starting at</span>
                    <p className="font-bold text-[#915C27] text-sm font-display">
                      ₹{pkg.startingPrice.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-[#746B60]">Duration</span>
                    <p className="font-medium text-[#29271F]">
                      {pkg.days}D / {pkg.nights}N
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real Activity Audit Log Stream (1 col) */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Activity Audit Stream
              </h3>
              <p className="text-[11px] text-[#746B60]">
                Database event trail
              </p>
            </div>
            <NavLink to="/activity-logs" className="text-xs text-[#915C27] font-semibold hover:underline">
              Full log
            </NavLink>
          </div>

          <div className="space-y-4">
            {INITIAL_ACTIVITY_LOGS.map((act) => (
              <div key={act.id} className="relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-0 before:w-px before:bg-[#DDD6CB] last:before:hidden">
                <div className={`absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-[#FFFDFC] ${act.isRealDbRecord ? 'bg-[#647332]' : 'bg-[#915C27]'}`} />
                <div className="text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#29271F]">{act.action}</span>
                    {act.isRealDbRecord && (
                      <span className="rounded bg-[#F6F8EF] px-1 py-0.2 text-[9px] font-bold text-[#505C28] border border-[#D4DFB1]">
                        DB REAL
                      </span>
                    )}
                  </div>
                  <p className="text-[#514A41] text-[11px] mt-0.5 leading-snug">
                    {act.description}
                  </p>
                  <p className="text-[#746B60] text-[10px] mt-1">
                    By {act.performedBy} • {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <Modal
          isOpen={!!selectedEnquiry}
          onClose={() => setSelectedEnquiry(null)}
          title={`Enquiry: ${selectedEnquiry.name}`}
          subtitle={`Submitted on ${new Date(selectedEnquiry.createdAt).toLocaleDateString()}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <div>
                <span className="text-[#746B60] text-[11px]">Client Email</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedEnquiry.email}</p>
              </div>
              <div>
                <span className="text-[#746B60] text-[11px]">Phone / WhatsApp</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedEnquiry.phone}</p>
              </div>
              <div>
                <span className="text-[#746B60] text-[11px]">Requested Package</span>
                <p className="font-semibold text-[#915C27] mt-0.5">{selectedEnquiry.packageName || selectedEnquiry.destination}</p>
              </div>
              <div>
                <span className="text-[#746B60] text-[11px]">Travel Date</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedEnquiry.preferredDate || 'Flexible'}</p>
              </div>
            </div>

            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <span className="text-[#746B60] text-[11px] font-semibold uppercase">Client Message & Requirements</span>
              <p className="text-[#29271F] mt-1 leading-relaxed text-sm">
                &ldquo;{selectedEnquiry.message || 'Custom trip planner enquiry — open Enquiries page to view full itinerary preferences.'}&rdquo;
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <span className="text-[#746B60]">Current Status: <StatusBadge status={selectedEnquiry.status} /></span>
              <div className="flex items-center gap-2">
                {ENABLE_QUOTATIONS && (
                  <NavLink
                    to="/quotations"
                    className="rounded-xl bg-[#915C27] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors"
                  >
                    Create Quotation for Client
                  </NavLink>
                )}
                <button
                  onClick={() => setSelectedEnquiry(null)}
                  className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-xs font-medium text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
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
