import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { useAdminStats } from '../context/AdminStatsContext';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  customersApi,
  enquiriesApi,
  followUpsApi,
  type ApiCustomer,
  type ApiEnquiry,
  type ApiFollowUp,
  type ApiFollowUpStats,
  type FollowUpPriority,
  type FollowUpStatus,
} from '../lib/api';

function toLocalDateTimeInputValue(isoOrDate?: string): string {
  const date = isoOrDate ? new Date(isoOrDate) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const FollowUps: React.FC = () => {
  const { refreshStats } = useAdminStats();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('follow_ups', 'create');
  const canEdit = hasPermission('follow_ups', 'edit');
  const canDelete = hasPermission('follow_ups', 'delete');
  const canViewEnquiries = hasPermission('enquiries', 'view');
  const canViewCustomers = hasPermission('customers', 'view');
  const [followUps, setFollowUps] = useState<ApiFollowUp[]>([]);
  const [stats, setStats] = useState<ApiFollowUpStats>({
    total: 0,
    pending: 0,
    overdue: 0,
    completed: 0,
    highPriority: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'PENDING' | 'OVERDUE' | 'COMPLETED'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | FollowUpPriority>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [enquiries, setEnquiries] = useState<ApiEnquiry[]>([]);
  const [customers, setCustomers] = useState<ApiCustomer[]>([]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState<ApiFollowUp | null>(null);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<FollowUpPriority>('MEDIUM');
  const [status, setStatus] = useState<FollowUpStatus>('PENDING');
  const [enquiryId, setEnquiryId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiFollowUp | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [feedback]);

  const loadFollowUps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await followUpsApi.list({
        status: statusFilter,
        priority: priorityFilter,
        search: searchTerm.trim() || undefined,
      });
      setFollowUps(res.followUps);
      setStats(res.stats);
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        notify('error', err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, searchTerm, notify]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadFollowUps();
    }, 150);
    return () => clearTimeout(t);
  }, [loadFollowUps]);

  useEffect(() => {
    Promise.all([
      canViewEnquiries ? enquiriesApi.list({ limit: 100 }) : Promise.resolve(null),
      canViewCustomers ? customersApi.list({ limit: 100 }) : Promise.resolve(null),
    ])
      .then(([enqRes, custRes]) => {
        if (enqRes) setEnquiries(enqRes.enquiries);
        if (custRes) setCustomers(custRes.customers);
      })
      .catch(() => {
        // Ignore non-fatal dropdown preload errors
      });
  }, [canViewEnquiries, canViewCustomers]);

  const openCreateDrawer = () => {
    setEditingFollowUp(null);
    setTitle('');
    setDueDate(toLocalDateTimeInputValue());
    setPriority('MEDIUM');
    setStatus('PENDING');
    setEnquiryId('');
    setCustomerId('');
    setNotes('');
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (fu: ApiFollowUp) => {
    setEditingFollowUp(fu);
    setTitle(fu.title);
    setDueDate(toLocalDateTimeInputValue(fu.dueDate));
    setPriority(fu.priority);
    setStatus(fu.status);
    setEnquiryId(fu.enquiryId || '');
    setCustomerId(fu.customerId || '');
    setNotes(fu.notes || '');
    setFormError(null);
    setDrawerOpen(true);
  };

  const handleEnquirySelect = (nextEnquiryId: string) => {
    setEnquiryId(nextEnquiryId);
    if (nextEnquiryId) {
      const matched = enquiries.find((e) => e.id === nextEnquiryId);
      if (matched?.customerId) {
        setCustomerId(matched.customerId);
      }
    }
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError('Please enter a descriptive follow-up title.');
      return;
    }
    if (!dueDate) {
      setFormError('Please select a due date and time.');
      return;
    }

    const parsedIso = new Date(dueDate);
    if (Number.isNaN(parsedIso.getTime())) {
      setFormError('Invalid due date value.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        dueDate: parsedIso.toISOString(),
        priority,
        status,
        notes: notes.trim() || null,
        enquiryId: enquiryId || null,
        customerId: customerId || null,
      };

      if (editingFollowUp) {
        await followUpsApi.update(editingFollowUp.id, payload);
        notify('success', 'Follow-up reminder updated.');
      } else {
        await followUpsApi.create(payload);
        notify('success', 'Follow-up reminder created.');
      }

      setDrawerOpen(false);
      await Promise.all([loadFollowUps(), refreshStats()]);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save follow-up.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleComplete = async (fu: ApiFollowUp) => {
    const nextStatus: FollowUpStatus =
      fu.effectiveStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await followUpsApi.update(fu.id, { status: nextStatus });
      notify(
        'success',
        nextStatus === 'COMPLETED'
          ? `Marked "${fu.title}" as completed.`
          : `Reopened "${fu.title}".`,
      );
      await Promise.all([loadFollowUps(), refreshStats()]);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await followUpsApi.remove(deleteTarget.id);
      notify('success', `Deleted follow-up "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await Promise.all([loadFollowUps(), refreshStats()]);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to delete follow-up.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Follow-ups &amp; Client Tasks
            </h2>
            <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-xs font-semibold text-[#82520F] border border-[#E8CDA9]">
              {stats.pending} Pending
            </span>
            {stats.overdue > 0 && (
              <span className="rounded bg-[#FCF0ED] px-2 py-0.5 text-xs font-semibold text-[#A33E32] border border-[#F4E7D5]">
                {stats.overdue} Overdue
              </span>
            )}
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Scheduled enquiry follow-ups, client check-ins and consultation reminders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadFollowUps}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#FAF8F4] transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add Follow-up</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
              : 'border-[#E5B8B0] bg-[#FCF0ED] text-[#A33E32]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {feedback.message}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="rounded p-0.5">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search, Priority & Status Filter Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {([
            { key: 'all', label: `All (${stats.total})` },
            {
              key: 'PENDING',
              label: `Pending (${Math.max(0, stats.pending - stats.overdue)})`,
            },
            { key: 'OVERDUE', label: `Overdue (${stats.overdue})` },
            { key: 'COMPLETED', label: `Completed (${stats.completed})` },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                statusFilter === tab.key
                  ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                  : 'border border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60] hover:text-[#29271F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search follow-ups or clients..."
              className="w-full sm:w-56 rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2 pl-8 pr-3 text-xs text-[#29271F]"
            />
          </div>
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | FollowUpPriority)}
            className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41]"
          >
            <option value="all">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {loading && followUps.length === 0 ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center text-xs text-[#746B60]">
          Loading follow-up reminders from PostgreSQL...
        </div>
      ) : followUps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center space-y-3">
          <Clock className="mx-auto h-7 w-7 text-[#BDB3A5]" />
          <div>
            <p className="text-sm font-bold text-[#29271F]">No follow-up tasks found</p>
            <p className="text-xs text-[#746B60] mt-1">
              {statusFilter !== 'all' || priorityFilter !== 'all' || searchTerm
                ? 'Try adjusting your status, priority, or search filters.'
                : 'Schedule your first client follow-up reminder linked to an enquiry or customer.'}
            </p>
          </div>
          {statusFilter === 'all' && priorityFilter === 'all' && !searchTerm && canCreate && (
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-4 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Follow-up Reminder</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {followUps.map((fu) => (
            <div
              key={fu.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                fu.effectiveStatus === 'COMPLETED'
                  ? 'border-[#DDD6CB] bg-[#F2EEE7]/60 opacity-75'
                  : fu.effectiveStatus === 'OVERDUE'
                    ? 'border-[#E5B8B0] bg-[#FCF0ED]/40'
                    : 'border-[#DDD6CB] bg-[#FFFDFC] shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => handleToggleComplete(fu)}
                  aria-label={
                    fu.effectiveStatus === 'COMPLETED'
                      ? `Reopen ${fu.title}`
                      : `Complete ${fu.title}`
                  }
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    fu.effectiveStatus === 'COMPLETED'
                      ? 'border-[#505C28] bg-[#505C28] text-[#FFFDFC]'
                      : 'border-[#8E8476] bg-[#FFFDFC] text-transparent hover:border-[#915C27]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 stroke-[3]" />
                </button>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`font-bold text-sm ${
                        fu.effectiveStatus === 'COMPLETED'
                          ? 'line-through text-[#746B60]'
                          : 'text-[#29271F]'
                      }`}
                    >
                      {fu.title}
                    </h3>
                    <Badge
                      variant={
                        fu.priority === 'HIGH'
                          ? 'danger'
                          : fu.priority === 'MEDIUM'
                            ? 'warning'
                            : 'neutral'
                      }
                      size="sm"
                    >
                      {fu.priority}
                    </Badge>
                    <StatusBadge status={fu.effectiveStatus} />
                  </div>

                  {fu.notes && <p className="text-xs text-[#514A41]">{fu.notes}</p>}

                  <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-[#746B60]">
                    <span className="flex items-center gap-1 text-[#514A41]">
                      <User className="h-3 w-3 text-[#8E8476]" />
                      Client: <strong className="text-[#29271F]">{fu.customerName}</strong>
                    </span>
                    {fu.enquiry && (
                      <span className="flex items-center gap-1 text-[#915C27] font-medium">
                        <MessageSquare className="h-3 w-3" />
                        <span>
                          {fu.enquiry.packageName ||
                            fu.enquiry.destination ||
                            `Enquiry (${fu.enquiry.name})`}
                        </span>
                      </span>
                    )}
                    <span
                      className={`flex items-center gap-1 ${
                        fu.isOverdue ? 'font-semibold text-[#A33E32]' : 'text-[#746B60]'
                      }`}
                    >
                      <Calendar className="h-3 w-3" />
                      Due: {new Date(fu.dueDate).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:self-center shrink-0">
                {canEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(fu)}
                      className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
                    >
                      {fu.effectiveStatus === 'COMPLETED' ? 'Mark Pending' : 'Mark Complete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditDrawer(fu)}
                      title="Edit follow-up"
                      aria-label={`Edit ${fu.title}`}
                      className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2 text-[#514A41] hover:bg-[#F2EEE7]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(fu)}
                    title="Delete follow-up"
                    aria-label={`Delete ${fu.title}`}
                    className="rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] p-2 text-[#A33E32] hover:bg-[#F7DDD8]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Follow-up Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingFollowUp ? 'Edit Follow-up Reminder' : 'Create Follow-up Reminder'}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveDrawer} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-3.5 py-2.5 text-xs text-[#A33E32]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Follow-up Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call client to confirm Kerala itinerary dates"
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Due Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as FollowUpPriority)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>

          {editingFollowUp && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FollowUpStatus)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              >
                <option value="PENDING">Pending</option>
                <option value="OVERDUE">Overdue</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Linked Enquiry (Optional)
              </label>
              <select
                value={enquiryId}
                onChange={(e) => handleEnquirySelect(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              >
                <option value="">None</option>
                {enquiries.map((enq) => (
                  <option key={enq.id} value={enq.id}>
                    {enq.name} — {enq.packageName || enq.destination || enq.type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Linked Customer (Optional)
              </label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              >
                <option value="">None</option>
                {customers.map((cust) => (
                  <option key={cust.id} value={cust.id}>
                    {cust.name} ({cust.phone || cust.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Notes
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Consultation context, traveler preferences, or call checklist..."
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Saving...'
                  : editingFollowUp
                    ? 'Save Changes'
                    : 'Create Follow-up'}
              </span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Follow-up"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete follow-up "${deleteTarget.title}"?`
            : ''
        }
        confirmLabel="Delete Follow-up"
        variant="danger"
        isSubmitting={deleting}
      />
    </div>
  );
};
