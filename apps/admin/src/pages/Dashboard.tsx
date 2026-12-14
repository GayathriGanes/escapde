import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  MapPin,
  Package,
  MessageSquare,
  FileText,
  Clock,
  Image as ImageIcon,
  Plus,
  ChevronRight,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { type ApiEnquiry } from '../lib/api';
import { stripHtmlToPlainText } from '../lib/richText';
import { ENABLE_QUOTATIONS } from '../config/features';
import { useAdminStats } from '../context/AdminStatsContext';
import { useAuth } from '../context/AuthContext';

const PIPELINE_ROWS: Array<{
  key: keyof NonNullable<ReturnType<typeof useAdminStats>['summary']>['enquiries']['byStatus'];
  label: string;
  barClass: string;
  textClass: string;
}> = [
  { key: 'NEW', label: 'New Leads', barClass: 'bg-[#2D6467]', textClass: 'text-[#2D6467]' },
  { key: 'CONTACTED', label: 'Contacted', barClass: 'bg-[#82520F]', textClass: 'text-[#82520F]' },
  { key: 'QUALIFIED', label: 'Qualified', barClass: 'bg-[#647332]', textClass: 'text-[#647332]' },
  { key: 'QUOTATION_SENT', label: 'Quotation Sent', barClass: 'bg-[#915C27]', textClass: 'text-[#915C27]' },
  { key: 'FOLLOW_UP', label: 'Follow-up Required', barClass: 'bg-[#B37530]', textClass: 'text-[#915C27]' },
  { key: 'CONVERTED', label: 'Converted', barClass: 'bg-[#505C28]', textClass: 'text-[#505C28]' },
];

export const Dashboard: React.FC = () => {
  const { summary, loading, error, refreshStats } = useAdminStats();
  const { user, canAccessModule, hasPermission } = useAuth();
  const [selectedEnquiry, setSelectedEnquiry] = useState<ApiEnquiry | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshStats();
    } finally {
      setRefreshing(false);
    }
  };

  const totalDestinations = summary?.destinations.total ?? 0;
  const totalPackages = summary?.packages.total ?? 0;
  const totalMedia = summary?.media.total ?? 0;
  const newEnquiriesCount = summary?.enquiries.newCount ?? 0;
  const totalEnquiriesCount = summary?.enquiries.total ?? 0;
  const activeEnquiriesCount = summary?.enquiries.activeCount ?? 0;
  const pendingFollowUpsCount = summary?.followUps.pending ?? 0;
  const overdueFollowUpsCount = summary?.followUps.overdue ?? 0;

  const recentEnquiries = summary?.recentEnquiries ?? [];
  const upcomingFollowUps = summary?.upcomingFollowUps ?? [];
  const activePackages = summary?.activePackages ?? [];
  const recentActivity = summary?.recentActivity ?? [];

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner - Deep Olive (#292F17) */}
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
              Welcome back, {user?.name || 'Admin'}
            </h2>
            <p className="text-xs sm:text-sm text-[#DDD6CB] leading-relaxed">
              {loading && !summary
                ? 'Syncing live operational metrics from PostgreSQL...'
                : `Your role-scoped travel operations console is active (${user?.rbacRole?.name || user?.role || 'Admin'}).`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C8E40] bg-[#3C451F] px-3.5 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#505C28] transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            {canAccessModule('enquiries') && (
              <NavLink
                to="/enquiries"
                className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>Review Enquiries</span>
              </NavLink>
            )}
            {ENABLE_QUOTATIONS && hasPermission('quotations', 'create') && (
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

        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#647332]/25 blur-3xl pointer-events-none" />
      </div>

      {error && (
        <div className="rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] px-4 py-3 text-xs font-semibold text-[#8F3526]">
          {error}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
          ENABLE_QUOTATIONS ? 'xl:grid-cols-6' : 'xl:grid-cols-5'
        }`}
      >
        <StatCard
          title="Destinations"
          value={loading && !summary ? '—' : totalDestinations}
          subtitle={`${summary?.destinations.published ?? 0} Published · ${summary?.destinations.homePageSelected ?? 0} Home`}
          icon={MapPin}
          accentColor="bronze"
          isSample={false}
          trend={{
            value: `${summary?.destinations.domestic ?? 0} Dom / ${summary?.destinations.international ?? 0} Int`,
            isPositive: true,
            label: 'PostgreSQL DB',
          }}
        />
        <StatCard
          title="Packages"
          value={loading && !summary ? '—' : totalPackages}
          subtitle={`${summary?.packages.published ?? 0} Published · ${summary?.packages.archived ?? 0} Archived`}
          icon={Package}
          accentColor="olive"
          isSample={false}
          trend={{
            value: `${summary?.packages.draft ?? 0} Draft`,
            isPositive: true,
            label: 'PostgreSQL DB',
          }}
        />
        <StatCard
          title="Media Assets"
          value={loading && !summary ? '—' : totalMedia}
          subtitle="Library Catalog"
          icon={ImageIcon}
          accentColor="teal"
          isSample={false}
          trend={{ value: `${totalMedia} Stored`, isPositive: true, label: 'PostgreSQL DB' }}
        />
        <StatCard
          title="New Enquiries"
          value={loading && !summary ? '—' : newEnquiriesCount}
          subtitle={`${totalEnquiriesCount} Total Enquiries`}
          icon={MessageSquare}
          accentColor="amber"
          isSample={false}
          trend={{
            value: `${activeEnquiriesCount} Active`,
            isPositive: true,
            label: 'PostgreSQL DB',
          }}
        />
        <StatCard
          title="Follow-ups"
          value={loading && !summary ? '—' : pendingFollowUpsCount}
          subtitle={`${overdueFollowUpsCount} Overdue`}
          icon={Clock}
          accentColor="terracotta"
          isSample={false}
          trend={{
            value: `${summary?.followUps.total ?? 0} Total`,
            isPositive: overdueFollowUpsCount === 0,
            label: 'PostgreSQL DB',
          }}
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
                Inbound customer travel requests and bespoke trip planning enquiries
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
                {loading && !summary ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#746B60]">
                      Loading recent enquiries...
                    </td>
                  </tr>
                ) : recentEnquiries.length === 0 ? (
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
                          type="button"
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
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Enquiry Pipeline Overview
              </h3>
              <span className="text-[11px] font-semibold text-[#746B60]">
                {totalEnquiriesCount} Total
              </span>
            </div>
            <p className="text-xs text-[#746B60] mb-4">
              Live status distribution from PostgreSQL
            </p>

            <div className="space-y-2.5 text-xs">
              {PIPELINE_ROWS.map((row) => {
                const count = summary?.enquiries.byStatus?.[row.key] ?? 0;
                const pct =
                  totalEnquiriesCount > 0 ? Math.round((count / totalEnquiriesCount) * 100) : 0;
                return (
                  <div key={row.key}>
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[#514A41] font-medium">{row.label}</span>
                      <span className={`font-bold ${row.textClass}`}>{count}</span>
                    </div>
                    <div className="mt-1 w-full bg-[#F2EEE7] rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`${row.barClass} h-1.5 rounded-full transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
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
            {upcomingFollowUps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] p-4 text-center space-y-1.5">
                <p className="text-xs font-semibold text-[#29271F]">No pending follow-ups scheduled</p>
                <p className="text-[11px] text-[#746B60]">
                  Create enquiry reminders in the{' '}
                  <NavLink to="/follow-ups" className="text-[#915C27] font-semibold hover:underline">
                    Follow-ups
                  </NavLink>{' '}
                  module.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingFollowUps.slice(0, 3).map((fu) => (
                  <div
                    key={fu.id}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      fu.isOverdue
                        ? 'border-[#E5B8B0] bg-[#FCF0ED]/40'
                        : 'border-[#E8E2D8] bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#29271F] truncate">
                        {fu.customerName || 'Client Follow-up'}
                      </span>
                      <Badge
                        variant={fu.priority === 'HIGH' ? 'danger' : fu.priority === 'MEDIUM' ? 'warning' : 'neutral'}
                        size="sm"
                      >
                        {fu.priority}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#514A41] leading-snug">{fu.title}</p>
                    <p
                      className={`text-[10px] font-medium ${
                        fu.isOverdue ? 'text-[#A33E32]' : 'text-[#82520F]'
                      }`}
                    >
                      {fu.isOverdue ? 'Overdue · ' : 'Due '}
                      {new Date(fu.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Travel Packages Showcase & Activity Stream */}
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
                Published itineraries synced from PostgreSQL
              </p>
            </div>
            <NavLink
              to="/packages"
              className="flex items-center gap-1 text-xs font-semibold text-[#915C27] hover:text-[#74481E] transition-colors"
            >
              <span>Manage All {totalPackages}</span>
              <ChevronRight className="h-4 w-4" />
            </NavLink>
          </div>

          {activePackages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] p-8 text-center text-xs text-[#746B60]">
              No published travel packages available yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activePackages.map((pkg) => (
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
                        {pkg.showPrice && pkg.startingPrice > 0
                          ? `₹${pkg.startingPrice.toLocaleString('en-IN')}`
                          : 'On Request'}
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
          )}
        </div>

        {/* Real Activity Audit Log Stream (1 col) */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Activity Audit Stream
              </h3>
              <p className="text-[11px] text-[#746B60]">
                Live PostgreSQL event trail
              </p>
            </div>
            <NavLink to="/activity-logs" className="text-xs text-[#915C27] font-semibold hover:underline">
              Full log
            </NavLink>
          </div>

          {recentActivity.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#746B60]">
              No administrative activity recorded yet.
            </div>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-0 before:w-px before:bg-[#DDD6CB] last:before:hidden"
                >
                  <div className="absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-[#FFFDFC] bg-[#647332]" />
                  <div className="text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-[#29271F]">{act.action}</span>
                      <span className="rounded bg-[#F6F8EF] px-1 py-0.2 text-[9px] font-bold text-[#505C28] border border-[#D4DFB1]">
                        DB LIVE
                      </span>
                    </div>
                    <p className="text-[#514A41] text-[11px] mt-0.5 leading-snug">
                      {act.description}
                    </p>
                    <p className="text-[#746B60] text-[10px] mt-1">
                      By {act.performedBy} •{' '}
                      {new Date(act.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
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
                <p className="font-semibold text-[#915C27] mt-0.5">
                  {selectedEnquiry.packageName || selectedEnquiry.destination || 'General Enquiry'}
                </p>
              </div>
              <div>
                <span className="text-[#746B60] text-[11px]">Travel Date</span>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {selectedEnquiry.preferredDate || 'Flexible'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <span className="text-[#746B60] text-[11px] font-semibold uppercase">
                Client Message &amp; Requirements
              </span>
              <p className="text-[#29271F] mt-1 leading-relaxed text-sm">
                &ldquo;
                {selectedEnquiry.message ||
                  'Custom trip planner enquiry — open Enquiries page to view full itinerary preferences.'}
                &rdquo;
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <span className="text-[#746B60]">
                Current Status: <StatusBadge status={selectedEnquiry.status} />
              </span>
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
                  type="button"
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
