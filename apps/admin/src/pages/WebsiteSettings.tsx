import React, { useState } from 'react';
import {
  Settings,
  Compass,
  Phone,
  Mail,
  Instagram,
  MapPin,
  Clock,
  Save,
  Check,
  Search,
  Globe,
  Database,
} from 'lucide-react';
import { INITIAL_WEBSITE_SETTINGS } from '../data/travel-data';

export const WebsiteSettings: React.FC = () => {
  const [settings, setSettings] = useState(INITIAL_WEBSITE_SETTINGS);
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Website & Brand Settings
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              Synced with PostgreSQL
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Global brand identity, contact information, Coimbatore headquarters address and default SEO metadata.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
        >
          {isSaved ? (
            <>
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>Settings Saved!</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Settings</span>
            </>
          )}
        </button>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand & Identity Card */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-3">
            <Compass className="h-4 w-4 text-[#915C27]" />
            <h3 className="text-sm font-bold text-[#29271F] font-display">
              Brand Identity
            </h3>
          </div>

          {/* Official Brand Logo */}
          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-2">
              Official Brand Logo & Emblem
            </label>
            <div className="flex items-center gap-4 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-xs">
                <img src="/logo.jpg" alt="Escapde Travels Official Logo" className="h-full w-full object-cover" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-[#29271F]">Escapde Handcrafted Map & Pin Logo</p>
                <p className="text-[11px] text-[#746B60] mt-0.5">Warm earthbound bronze background with white hand-drawn linework</p>
                <span className="mt-1.5 inline-block rounded bg-[#F6F8EF] px-2 py-0.5 text-[10px] font-semibold text-[#505C28] border border-[#505C28]/20">
                  Active in Admin Navigation, Login, Favicon & Quotations
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Brand Name
            </label>
            <input
              type="text"
              value={settings.brandName}
              onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Brand Tagline
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Instagram Handle
            </label>
            <div className="relative">
              <Instagram className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                value={settings.instagram}
                onChange={(e) => setSettings({ ...settings, instagram: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 pl-9 text-xs text-[#29271F] transition-all"
              />
            </div>
          </div>
        </div>

        {/* Contact Channels Card */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-3">
            <Phone className="h-4 w-4 text-[#915C27]" />
            <h3 className="text-sm font-bold text-[#29271F] font-display">
              Official Contact Channels
            </h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Customer Support Phone / WhatsApp
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 pl-9 text-xs text-[#29271F] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Official Booking Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 pl-9 text-xs text-[#29271F] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Consultation Hours
            </label>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                value={settings.businessHours}
                onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 pl-9 text-xs text-[#29271F] transition-all"
              />
            </div>
          </div>
        </div>

        {/* Office Address Card */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-3">
            <MapPin className="h-4 w-4 text-[#915C27]" />
            <h3 className="text-sm font-bold text-[#29271F] font-display">
              Headquarters Office
            </h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Registered Office Address
            </label>
            <textarea
              rows={3}
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
            />
          </div>
        </div>

        {/* SEO Metadata Card */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-3">
            <Globe className="h-4 w-4 text-[#915C27]" />
            <h3 className="text-sm font-bold text-[#29271F] font-display">
              Default SEO Meta
            </h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              SEO Title Tag
            </label>
            <input
              type="text"
              value={settings.defaultSeoTitle}
              onChange={(e) => setSettings({ ...settings, defaultSeoTitle: e.target.value })}
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Meta Description
            </label>
            <textarea
              rows={2}
              value={settings.defaultSeoDescription}
              onChange={(e) => setSettings({ ...settings, defaultSeoDescription: e.target.value })}
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] transition-all"
            />
          </div>
        </div>
      </form>
    </div>
  );
};
