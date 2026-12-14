import React, { useEffect, useState } from 'react';
import {
  Download,
  Search,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { activityLogsApi, type ApiActivityLog } from '../lib/api';

export const ActivityLogs: React.FC = () => {
  const { hasPermission } = useAuth();
  const canExport = hasPermission('activity_logs', 'export');
  const [logs, setLogs] = useState<ApiActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await activityLogsApi.list();
      setLogs(res.logs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = logs.filter(
    (l) =>
      l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.performedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.entityType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Administrative Activity Logs
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#505C28]/20">
              {logs.length} Live DB Records
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Immutable log of all Super Admin actions, schema migrations, and operational events.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canExport && (
            <a
              href={activityLogsApi.exportUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </a>
          )}
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8476]" />
        <input
          type="text"
          placeholder="Search activity audit logs by action, keyword, or user..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#8E8476] focus:border-[#915C27] focus:outline-none focus:ring-1 focus:ring-[#915C27] transition-colors"
        />
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DDD6CB] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Action Event</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Performed By</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8] font-mono text-[11px]">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF8F4] transition-colors">
                  <td className="py-3 px-4 font-bold text-[#915C27]">
                    {log.action}
                  </td>
                  <td className="py-3 px-4 text-[#746B60]">
                    <span className="rounded bg-[#FAF8F4] px-1.5 py-0.5 text-[10px] text-[#746B60] border border-[#DDD6CB]">
                      {log.entityType}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-sans text-xs text-[#29271F]">
                    {log.description}
                  </td>
                  <td className="py-3 px-4 font-sans text-xs font-medium text-[#29271F]">
                    {log.performedBy}
                  </td>
                  <td className="py-3 px-4 text-[#746B60]">
                    {log.ipAddress}
                  </td>
                  <td className="py-3 px-4 font-sans text-xs text-[#746B60]">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-sans">
                    {log.isRealDbRecord ? (
                      <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-[10px] font-bold text-[#505C28] border border-[#505C28]/20">
                        DB REAL
                      </span>
                    ) : (
                      <span className="rounded bg-[#FAF8F4] px-2 py-0.5 text-[10px] text-[#746B60] border border-[#DDD6CB]">
                        SAMPLE
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
