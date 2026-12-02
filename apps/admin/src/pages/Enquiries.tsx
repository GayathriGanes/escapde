import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  MessageSquare,
  Search,
  Filter,
  Phone,
  Mail,
  Calendar,
  User,
  Compass,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { INITIAL_ENQUIRIES, EnquiryItem } from '../data/travel-data';

export const Enquiries: React.FC = () => {
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>(INITIAL_ENQUIRIES);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedEnquiry, setSelectedEnquiry] = useState<EnquiryItem | null>(null);

  const filteredEnquiries = enquiries.filter((enq) => {
    const matchesSearch =
      enq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enq.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enq.phone.includes(searchTerm) ||
      (enq.packageName && enq.packageName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (enq.destination && enq.destination.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || enq.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleUpdateStatus = (newStatus: EnquiryItem['status']) => {
    if (!selectedEnquiry) return;
    const updated = enquiries.map((e) =>
      e.id === selectedEnquiry.id ? { ...e, status: newStatus } : e
    );
    setEnquiries(updated);
    setSelectedEnquiry({ ...selectedEnquiry, status: newStatus });
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Customer Enquiries & Leads
            </h2>
            <span className="rounded bg-[#EDF5F4] px-2 py-0.5 text-xs font-semibold text-[#2D6467] border border-[#B8D5D6]">
              {enquiries.length} Inbound Requests
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Coordinate trip preferences, schedule follow-ups and generate custom quotations directly with customers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NavLink
            to="/quotations"
            className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
          >
            <FileText className="h-4 w-4 stroke-[2.2]" />
            <span>Go to Quotations</span>
          </NavLink>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
          <input
            type="text"
            placeholder="Search by client name, email, phone number or destination..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-1 self-start sm:self-auto overflow-x-auto">
          {['all', 'NEW', 'QUALIFIED', 'QUOTATION_SENT', 'FOLLOW_UP'].map((statusKey) => (
            <button
              key={statusKey}
              onClick={() => setStatusFilter(statusKey)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors uppercase ${
                statusFilter === statusKey
                  ? 'bg-[#29271F] text-[#FFFDFC] shadow-xs'
                  : 'text-[#746B60] hover:text-[#29271F]'
              }`}
            >
              {statusKey === 'all' ? 'All (5)' : statusKey.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Enquiries Table */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8E2D8] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Contact Channels</th>
                <th className="py-3 px-4">Package / Destination</th>
                <th className="py-3 px-4">Travel Date</th>
                <th className="py-3 px-4">Guests</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8]">
              {filteredEnquiries.map((enq) => (
                <tr key={enq.id} className="hover:bg-[#FAF8F4] transition-colors">
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#29271F]">{enq.name}</p>
                    <span className="text-[10px] text-[#746B60] uppercase font-medium">{enq.type}</span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-[#29271F]">{enq.phone}</p>
                    <p className="text-[11px] text-[#746B60]">{enq.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#915C27]">{enq.packageName || enq.destination}</p>
                    {enq.packageIdentifier && (
                      <span className="text-[10px] text-[#746B60] font-mono">{enq.packageIdentifier}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[#514A41]">
                    {enq.preferredDate || 'Flexible'}
                  </td>
                  <td className="py-3 px-4 text-[#514A41]">
                    {enq.adults || 2} Adults {enq.children ? `+ ${enq.children} Ch` : ''}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={enq.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setSelectedEnquiry(enq)}
                      className="rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <Modal
          isOpen={!!selectedEnquiry}
          onClose={() => setSelectedEnquiry(null)}
          title={`Enquiry: ${selectedEnquiry.name}`}
          subtitle={`Submitted ${new Date(selectedEnquiry.createdAt).toLocaleString()}`}
          maxWidth="3xl"
        >
          <div className="space-y-5 text-xs text-[#29271F]">
            {/* Quick Contact & Trip Details */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Phone</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedEnquiry.phone}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Email</span>
                <p className="font-semibold text-[#29271F] mt-0.5 truncate">{selectedEnquiry.email}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Travel Date</span>
                <p className="font-semibold text-[#915C27] mt-0.5">{selectedEnquiry.preferredDate || 'Flexible'}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Assigned Admin</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedEnquiry.assignedTo}</p>
              </div>
            </div>

            {/* Inbound Requirement Message */}
            <div>
              <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                Client Requirements Message
              </h4>
              <p className="text-[#514A41] leading-relaxed bg-[#FAF8F4] p-4 rounded-xl border border-[#DDD6CB] text-sm">
                "{selectedEnquiry.message}"
              </p>
            </div>

            {/* Status Transition Control */}
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2">
              <label className="block text-[11px] font-bold text-[#514A41] uppercase tracking-wider">
                Update Enquiry Pipeline Status
              </label>
              <div className="flex flex-wrap gap-2">
                {(['NEW', 'CONTACTED', 'QUALIFIED', 'QUOTATION_SENT', 'FOLLOW_UP', 'CONVERTED', 'LOST'] as const).map(
                  (statusOpt) => (
                    <button
                      key={statusOpt}
                      onClick={() => handleUpdateStatus(statusOpt)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        selectedEnquiry.status === statusOpt
                          ? 'bg-[#915C27] text-[#FFFDFC] shadow-xs'
                          : 'border border-[#DDD6CB] bg-[#FFFDFC] text-[#514A41] hover:bg-[#F2EEE7] hover:text-[#29271F]'
                      }`}
                    >
                      {statusOpt.replace('_', ' ')}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <span className="text-[#746B60]">Current Status: <StatusBadge status={selectedEnquiry.status} /></span>
              <div className="flex items-center gap-2">
                <NavLink
                  to="/quotations"
                  className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
                >
                  Create Quotation from Enquiry
                </NavLink>
                <button
                  onClick={() => setSelectedEnquiry(null)}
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
