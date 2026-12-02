import React, { useState } from 'react';
import {
  Users,
  Search,
  Mail,
  Phone,
  MapPin,
  Tag,
  FileText,
  MessageSquare,
  Plus,
  Compass,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { INITIAL_CUSTOMERS, CustomerItem } from '../data/travel-data';

export const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerItem[]>(INITIAL_CUSTOMERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      c.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Customer Directory
            </h2>
            <span className="rounded bg-[#EAF0D8] px-2 py-0.5 text-xs font-semibold text-[#3C451F] border border-[#D4DFB1]">
              {customers.length} Client Profiles
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Client profiles with travel style preferences, enquiry history and internal consultation notes.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
        <input
          type="text"
          placeholder="Search customers by name, email, phone or city..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
        />
      </div>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.map((cust) => (
          <div
            key={cust.id}
            onClick={() => setSelectedCustomer(cust)}
            className="group cursor-pointer rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 transition-all hover:border-[#8E8476] hover:shadow-md flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#915C27] text-sm font-bold text-[#FFFDFC]">
                    {cust.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-[#29271F] text-sm group-hover:text-[#915C27] transition-colors font-display">
                      {cust.name}
                    </h3>
                    <p className="text-xs text-[#746B60] flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 text-[#8E8476]" />
                      {cust.city}, {cust.country}
                    </p>
                  </div>
                </div>
              </div>

              {/* Contact strip */}
              <div className="space-y-1 text-xs text-[#514A41] border-t border-[#E8E2D8] pt-3 mb-3">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-[#8E8476]" />
                  <span>{cust.phone}</span>
                </p>
                <p className="flex items-center gap-2 truncate">
                  <Mail className="h-3.5 w-3.5 text-[#8E8476]" />
                  <span className="truncate">{cust.email}</span>
                </p>
              </div>

              {/* Preferences tags */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {cust.preferences.map((p, idx) => (
                  <span key={idx} className="rounded bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium text-[#514A41] border border-[#DDD6CB]">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom history counter */}
            <div className="border-t border-[#E8E2D8] bg-[#FAF8F4] -mx-5 -mb-5 px-5 py-2.5 flex items-center justify-between text-[11px] text-[#746B60] rounded-b-2xl">
              <span className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 text-[#915C27]" />
                {cust.totalEnquiries} Enquiries • {cust.totalQuotations} Quotes
              </span>
              <span className="text-[#915C27] font-semibold group-hover:underline">
                View Profile →
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <Modal
          isOpen={!!selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          title={selectedCustomer.name}
          subtitle={`Client from ${selectedCustomer.city}, ${selectedCustomer.country}`}
        >
          <div className="space-y-4 text-xs text-[#29271F]">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Phone</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedCustomer.phone}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Email</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedCustomer.email}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Location</span>
                <p className="font-semibold text-[#29271F] mt-0.5">{selectedCustomer.city}, {selectedCustomer.country}</p>
              </div>
              <div>
                <span className="text-[10px] text-[#746B60] uppercase font-semibold">Enquiries / Quotes</span>
                <p className="font-semibold text-[#915C27] mt-0.5">{selectedCustomer.totalEnquiries} Enquiries • {selectedCustomer.totalQuotations} Quotes</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                Travel Style & Preferences
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedCustomer.preferences.map((p, idx) => (
                  <span key={idx} className="rounded-lg bg-[#EAF0D8] border border-[#D4DFB1] px-3 py-1 text-xs text-[#3C451F] font-semibold">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#29271F] uppercase tracking-wider mb-1.5">
                Internal Consultation Notes
              </h4>
              <p className="text-[#514A41] leading-relaxed bg-[#FAF8F4] p-3.5 rounded-xl border border-[#DDD6CB]">
                "{selectedCustomer.internalNotes}"
              </p>
            </div>

            <div className="flex justify-end border-t border-[#E8E2D8] pt-4">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
