import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Phone,
  Calendar,
  User,
  Plus,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { INITIAL_FOLLOW_UPS, FollowUpItem } from '../data/travel-data';

export const FollowUps: React.FC = () => {
  const [followUps, setFollowUps] = useState<FollowUpItem[]>(INITIAL_FOLLOW_UPS);
  const [statusFilter, setStatusFilter] = useState<'all' | 'PENDING' | 'COMPLETED' | 'OVERDUE'>('all');

  const filteredFollowUps = followUps.filter((f) =>
    statusFilter === 'all' ? true : f.status === statusFilter
  );

  const toggleComplete = (id: string) => {
    const updated = followUps.map((f) =>
      f.id === id
        ? {
            ...f,
            status: f.status === 'COMPLETED' ? ('PENDING' as const) : ('COMPLETED' as const),
          }
        : f
    );
    setFollowUps(updated);
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Follow-ups & Client Tasks
            </h2>
            <span className="rounded bg-[#FCF0ED] px-2 py-0.5 text-xs font-semibold text-[#A33E32] border border-[#F4E7D5]">
              {followUps.filter((f) => f.status === 'PENDING').length} Pending Tasks
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Scheduled client check-ins, quotation decision deadlines and consultation reminders.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#DDD6CB] pb-2">
        {(['all', 'PENDING', 'OVERDUE', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold uppercase transition-all ${
              statusFilter === tab
                ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                : 'border border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60] hover:text-[#29271F]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredFollowUps.map((fu) => (
          <div
            key={fu.id}
            className={`rounded-2xl border p-4 sm:p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              fu.status === 'COMPLETED'
                ? 'border-[#DDD6CB] bg-[#F2EEE7]/60 opacity-60'
                : fu.status === 'OVERDUE'
                ? 'border-[#F4E7D5] bg-[#FCF0ED]/40'
                : 'border-[#DDD6CB] bg-[#FFFDFC] shadow-xs'
            }`}
          >
            <div className="flex items-start gap-3 sm:gap-4">
              <button
                onClick={() => toggleComplete(fu.id)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  fu.status === 'COMPLETED'
                    ? 'border-[#505C28] bg-[#505C28] text-[#FFFDFC]'
                    : 'border-[#8E8476] bg-[#FFFDFC] text-transparent hover:border-[#915C27]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 stroke-[3]" />
              </button>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3
                    className={`font-bold text-sm ${
                      fu.status === 'COMPLETED' ? 'line-through text-[#746B60]' : 'text-[#29271F]'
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
                </div>

                <p className="text-xs text-[#514A41]">{fu.notes}</p>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#746B60]">
                  <span className="flex items-center gap-1 text-[#514A41]">
                    <User className="h-3 w-3 text-[#8E8476]" />
                    Client: <strong className="text-[#29271F]">{fu.customerName}</strong>
                  </span>
                  {fu.quotationNo && (
                    <span className="rounded bg-[#FBF6EF] px-1.5 py-0.2 text-[#915C27] font-mono text-[10px] border border-[#E8CDA9]">
                      {fu.quotationNo}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[#746B60]">
                    <Calendar className="h-3 w-3 text-[#8E8476]" />
                    Due: {new Date(fu.dueDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:self-center">
              <button
                onClick={() => toggleComplete(fu.id)}
                className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
              >
                {fu.status === 'COMPLETED' ? 'Mark Pending' : 'Mark Complete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
