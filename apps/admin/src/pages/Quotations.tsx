import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Printer,
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  Download,
  Compass,
} from 'lucide-react';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { Modal } from '../components/ui/Modal';
import { INITIAL_QUOTATIONS, QuotationItem } from '../data/travel-data';

export const Quotations: React.FC = () => {
  const [quotations, setQuotations] = useState<QuotationItem[]>(INITIAL_QUOTATIONS);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuote, setSelectedQuote] = useState<QuotationItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [newQuote, setNewQuote] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    packageTitle: 'Switzerland Alpine Explorer',
    destination: 'Switzerland',
    validDays: 14,
    baseAmount: 189000,
    guests: 2,
    discount: 5000,
  });

  const filteredQuotations = quotations.filter(
    (q) =>
      q.quotationNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.destination.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    const subtotal = newQuote.baseAmount * newQuote.guests;
    const tax = Math.round(subtotal * 0.05);
    const total = subtotal + tax - newQuote.discount;
    const validUntilDate = new Date();
    validUntilDate.setDate(validUntilDate.getDate() + newQuote.validDays);

    const quoteNumber = `ESC-Q-2026-00${quotations.length + 1}`;

    const created: QuotationItem = {
      id: `quot-00${quotations.length + 1}`,
      quotationNo: quoteNumber,
      customerName: newQuote.customerName || 'Sample Client',
      customerEmail: newQuote.customerEmail || 'client@example.com',
      customerPhone: newQuote.customerPhone || '+91 98401 00000',
      packageTitle: newQuote.packageTitle,
      destination: newQuote.destination,
      validUntil: validUntilDate.toISOString(),
      currency: 'INR',
      subtotal,
      taxAmount: tax,
      discountAmount: newQuote.discount,
      totalAmount: total,
      status: 'SENT',
      lineItems: [
        {
          description: `${newQuote.packageTitle} (${newQuote.guests} Guests @ ₹${newQuote.baseAmount.toLocaleString('en-IN')})`,
          quantity: newQuote.guests,
          unitPrice: newQuote.baseAmount,
          total: subtotal,
        },
        {
          description: 'GST & Tourism Service Tax (5%)',
          quantity: 1,
          unitPrice: tax,
          total: tax,
        },
        ...(newQuote.discount > 0
          ? [
              {
                description: 'Special Early Booking Courtesy Discount',
                quantity: 1,
                unitPrice: -newQuote.discount,
                total: -newQuote.discount,
              },
            ]
          : []),
      ],
      createdAt: new Date().toISOString(),
      isSample: true,
    };

    setQuotations([created, ...quotations]);
    setIsCreating(false);
    setSelectedQuote(created);
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Quotations & Estimates
            </h2>
            <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-xs font-semibold text-[#915C27] border border-[#E8CDA9]">
              Direct Coordination
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Create itemized trip quotations, manage client review cycles and generate printable travel estimates.
          </p>
        </div>

        <button
          onClick={() => setIsCreating(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>New Quotation</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
        <input
          type="text"
          placeholder="Search quotations by quote number (ESC-Q-2026-001), client, or destination..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60] transition-colors"
        />
      </div>

      {/* Quotations Table */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8E2D8] bg-[#FAF8F4] text-[11px] font-semibold text-[#746B60] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Quote No</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Destination / Trip</th>
                <th className="py-3 px-4">Valid Until</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8]">
              {filteredQuotations.map((quote) => (
                <tr key={quote.id} className="hover:bg-[#FAF8F4] transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-[#915C27]">
                    {quote.quotationNo}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#29271F]">{quote.customerName}</p>
                    <p className="text-[11px] text-[#746B60]">{quote.customerPhone}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-[#29271F] font-medium">{quote.packageTitle}</p>
                    <span className="text-[10px] text-[#746B60]">{quote.destination}</span>
                  </td>
                  <td className="py-3 px-4 text-[#514A41]">
                    {new Date(quote.validUntil).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#29271F] text-sm font-display">
                    ₹{quote.totalAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={quote.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setSelectedQuote(quote)}
                      className="rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-[11px] font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
                    >
                      Preview Quote
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quote Preview & Invoice Document Modal */}
      {selectedQuote && (
        <Modal
          isOpen={!!selectedQuote}
          onClose={() => setSelectedQuote(null)}
          title={`Quotation: ${selectedQuote.quotationNo}`}
          subtitle={`Issued by Escapde Travels for ${selectedQuote.customerName}`}
          maxWidth="3xl"
        >
          <div className="space-y-6 text-xs bg-[#FFFDFC] p-6 rounded-2xl border border-[#DDD6CB] text-[#29271F]">
            {/* Document Header */}
            <div className="flex items-start justify-between border-b border-[#E8E2D8] pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-xs">
                  <img src="/logo.jpg" alt="Escapde Travels" className="h-full w-full object-cover" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#29271F] font-display">Escapde Travels</h3>
                  <p className="text-[11px] text-[#746B60]">1836, Thadagam Road, Coimbatore, India</p>
                  <p className="text-[11px] text-[#746B60]">+91 93427 31932 • bookingbyescapde@gmail.com</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono font-bold text-[#915C27]">{selectedQuote.quotationNo}</p>
                <p className="text-[11px] text-[#746B60] mt-1">Valid Until: {new Date(selectedQuote.validUntil).toLocaleDateString()}</p>
                <div className="mt-1"><StatusBadge status={selectedQuote.status} /></div>
              </div>
            </div>

            {/* Recipient info */}
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4">
              <span className="text-[10px] text-[#746B60] uppercase tracking-wider font-semibold">Prepared For</span>
              <h4 className="text-sm font-bold text-[#29271F] mt-0.5">{selectedQuote.customerName}</h4>
              <p className="text-xs text-[#514A41] mt-0.5">{selectedQuote.customerPhone} • {selectedQuote.customerEmail}</p>
              <p className="text-xs text-[#915C27] font-semibold mt-1">Trip: {selectedQuote.packageTitle} ({selectedQuote.destination})</p>
            </div>

            {/* Itemized Line Items */}
            <div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E8E2D8] text-[11px] font-semibold text-[#746B60] uppercase">
                  <tr>
                    <th className="py-2">Item Description</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Unit Price</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E2D8]">
                  {selectedQuote.lineItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 text-[#29271F]">{item.description}</td>
                      <td className="py-2.5 text-center text-[#746B60]">{item.quantity}</td>
                      <td className="py-2.5 text-right text-[#746B60]">
                        {item.unitPrice < 0 ? `-₹${Math.abs(item.unitPrice).toLocaleString('en-IN')}` : `₹${item.unitPrice.toLocaleString('en-IN')}`}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#29271F]">
                        {item.total < 0 ? `-₹${Math.abs(item.total).toLocaleString('en-IN')}` : `₹${item.total.toLocaleString('en-IN')}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals Summary */}
              <div className="border-t border-[#E8E2D8] pt-3 space-y-1.5 text-right">
                <div className="flex justify-between text-[#746B60]">
                  <span>Subtotal:</span>
                  <span>₹{selectedQuote.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-[#746B60]">
                  <span>GST & Service Taxes (5%):</span>
                  <span>₹{selectedQuote.taxAmount.toLocaleString('en-IN')}</span>
                </div>
                {selectedQuote.discountAmount > 0 && (
                  <div className="flex justify-between text-[#505C28] font-semibold">
                    <span>Courtesy Discount:</span>
                    <span>-₹{selectedQuote.discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#DDD6CB] pt-2 text-base font-bold text-[#29271F]">
                  <span>Total Estimated Amount:</span>
                  <span className="text-[#915C27] font-display">₹{selectedQuote.totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Terms notice */}
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3 text-[11px] text-[#746B60]">
              <p className="font-bold text-[#29271F]">Quotation Terms:</p>
              <p className="mt-0.5">Rates are subject to flight & hotel availability at the time of final confirmation. Direct offline coordination and bank transfer details will be shared upon itinerary approval.</p>
            </div>

            {/* Actions Footer */}
            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-4">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
              >
                <Printer className="h-3.5 w-3.5 text-[#915C27]" />
                <span>Print Quotation</span>
              </button>
              <button
                onClick={() => setSelectedQuote(null)}
                className="rounded-xl bg-[#915C27] px-4 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E]"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create New Quotation Drawer */}
      {isCreating && (
        <Drawer
          isOpen={isCreating}
          onClose={() => setIsCreating(false)}
          title="Create Handcrafted Travel Quotation"
          subtitle="Generate itemized estimate for direct customer coordination"
          maxWidth="xl"
          footer={
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-quotation-form"
                className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E]"
              >
                Generate & Issue Quotation
              </button>
            </div>
          }
        >
          <form id="create-quotation-form" onSubmit={handleCreateQuotation} className="space-y-4 text-xs text-[#29271F]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#514A41] uppercase mb-1">
                  Client Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Arun Sharma"
                  value={newQuote.customerName}
                  onChange={(e) => setNewQuote({ ...newQuote, customerName: e.target.value })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#514A41] uppercase mb-1">
                  Client Phone / WhatsApp
                </label>
                <input
                  type="text"
                  required
                  placeholder="+91 98401 23456"
                  value={newQuote.customerPhone}
                  onChange={(e) => setNewQuote({ ...newQuote, customerPhone: e.target.value })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#514A41] uppercase mb-1">
                Select Package
              </label>
              <select
                value={newQuote.packageTitle}
                onChange={(e) => {
                  const title = e.target.value;
                  const price = title.includes('Switzerland') ? 189000 : title.includes('Bali') ? 74900 : title.includes('Dubai') ? 82900 : 38900;
                  setNewQuote({ ...newQuote, packageTitle: title, baseAmount: price });
                }}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
              >
                <option value="Switzerland Alpine Explorer">Switzerland Alpine Explorer (₹1,89,000 / person)</option>
                <option value="Bali Romantic Escape">Bali Romantic Escape (₹74,900 / person)</option>
                <option value="Dubai City & Luxury Experience">Dubai City & Luxury Experience (₹82,900 / person)</option>
                <option value="Kashmir Scenic Retreat">Kashmir Scenic Retreat (₹38,900 / person)</option>
                <option value="Thailand Island Discovery">Thailand Island Discovery (₹58,900 / person)</option>
                <option value="Kerala Backwater Escape">Kerala Backwater Escape (₹24,900 / person)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#514A41] uppercase mb-1">
                  Number of Guests
                </label>
                <input
                  type="number"
                  min="1"
                  value={newQuote.guests}
                  onChange={(e) => setNewQuote({ ...newQuote, guests: parseInt(e.target.value) || 1 })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#514A41] uppercase mb-1">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={newQuote.discount}
                  onChange={(e) => setNewQuote({ ...newQuote, discount: parseInt(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#514A41] uppercase mb-1">
                  Validity (Days)
                </label>
                <input
                  type="number"
                  min="3"
                  value={newQuote.validDays}
                  onChange={(e) => setNewQuote({ ...newQuote, validDays: parseInt(e.target.value) || 14 })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
            </div>
          </form>
        </Drawer>
      )}
    </div>
  );
};
