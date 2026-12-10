import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  Layout,
  MessageSquare,
  HelpCircle,
  Sparkles,
  Save,
  Check,
  Compass,
  Star,
  Plus,
  Trash2,
  Image as ImageIcon,
  Upload,
  RotateCcw,
  AlertCircle,
  X,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { ApiError, mediaApi, siteSettingsApi } from '../lib/api';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
]);
const ALLOWED_LOGO_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];

function resolveAdminPreviewLogoSrc(url: string | null, updatedAt: string | null): string {
  if (!url) return '/logo.jpg';
  if (!updatedAt) return url;
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${ts}`;
}

export const WebsiteContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'hero' | 'about' | 'collections' | 'testimonials' | 'faq' | 'logo'
  >('hero');
  const [isSaved, setIsSaved] = useState(false);

  const [savedLogoUrl, setSavedLogoUrl] = useState<string | null>(null);
  const [logoUpdatedAt, setLogoUpdatedAt] = useState<string | null>(null);
  const [loadingLogo, setLoadingLogo] = useState(true);
  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [pendingRestoreDefault, setPendingRestoreDefault] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [logoStatusMessage, setLogoStatusMessage] = useState<string | null>(null);
  const [logoErrorMessage, setLogoErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    siteSettingsApi
      .get()
      .then((res) => {
        if (!mounted) return;
        setSavedLogoUrl(res.settings?.logoUrl ?? null);
        setLogoUpdatedAt(res.settings?.updatedAt ?? null);
      })
      .catch((err) => {
        if (!mounted) return;
        setLogoErrorMessage(
          err instanceof ApiError ? err.message : 'Unable to load current website logo.',
        );
      })
      .finally(() => {
        if (mounted) setLoadingLogo(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (selectedPreviewUrl) {
        URL.revokeObjectURL(selectedPreviewUrl);
      }
    };
  }, [selectedPreviewUrl]);

  const [heroContent, setHeroContent] = useState({
    badgeText: 'Handcrafted Luxury Travel',
    headline: 'Where Every Journey’s Perfectly Mapped',
    subheadline: 'Bespoke domestic and international itineraries curated around your pace, preferences and style.',
    primaryCta: 'Explore Collections',
    secondaryCta: 'Request Custom Quote',
  });

  const [aboutContent, setAboutContent] = useState({
    title: 'The Art of Thoughtful Travel',
    story: 'At Escapde Travels, we believe travel shouldn’t feel like a cookie-cutter checklist. Founded in Coimbatore, we curate journeys that balance scenic immersion, luxury boutique stays, and flawless timing.',
    philosophy: 'From private Swiss rail carriages to intimate Dal Lake houseboats, our itineraries are hand-stitched with room to breathe.',
    stat1: '100% Tailored Routes',
    stat2: '24/7 Dedicated Support',
  });

  const [testimonials, setTestimonials] = useState([
    {
      id: 1,
      author: 'Vikram & Radhika S.',
      location: 'Bangalore',
      trip: 'Switzerland Alpine Explorer',
      quote: 'Our anniversary trip across Lucerne and Interlaken was magical. Every train transfer and hotel check-in was seamless.',
      rating: 5,
    },
    {
      id: 2,
      author: 'Dr. Anand K.',
      location: 'Chennai',
      trip: 'Kashmir Scenic Retreat',
      quote: 'Staying on the Dal Lake houseboat and taking the Gulmarg Gondola was unforgettable for our entire family.',
      rating: 5,
    },
  ]);

  const [faqs, setFaqs] = useState([
    {
      id: 1,
      question: 'How does booking work with Escapde Travels?',
      answer: 'After exploring our packages or submitting a custom enquiry, our travel specialist consults with you directly. We issue a formal itemized quotation and coordinate all confirmations with you.',
    },
    {
      id: 2,
      question: 'Can I customize the existing packages?',
      answer: 'Yes, every itinerary on our website can be extended, upgraded, or redesigned around your preferred dates, flights, and accommodation category.',
    },
    {
      id: 3,
      question: 'Do packages include international flights and visas?',
      answer: 'Our standard packages focus on land arrangements, scenic rail, accommodation and private transfers. However, we assist with flight suggestions and visa documentation support.',
    },
  ]);

  const clearPendingLogoSelection = () => {
    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
    }
    setSelectedLogoFile(null);
    setSelectedPreviewUrl(null);
    setPendingRestoreDefault(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setLogoErrorMessage(null);
    setLogoStatusMessage(null);
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_LOGO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = file.type ? ALLOWED_LOGO_TYPES.has(file.type.toLowerCase()) : hasValidExt;
    if (!hasValidExt || !hasValidMime) {
      setLogoErrorMessage('Please upload a PNG, JPG/JPEG, WebP, or SVG logo file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size === 0 || file.size > MAX_LOGO_BYTES) {
      setLogoErrorMessage('Logo file must be 5 MB or smaller.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.type === 'image/svg+xml' || lowerName.endsWith('.svg')) {
      try {
        const svgText = await file.text();
        if (
          !/<svg[\s>]/i.test(svgText) ||
          /<!(doctype|entity)\b|<\s*(script|foreignobject|iframe|object|embed)\b|\bon[a-z0-9_-]+\s*=|javascript\s*:/i.test(
            svgText,
          )
        ) {
          setLogoErrorMessage('Selected SVG contains unsafe or invalid markup and cannot be used.');
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }
      } catch {
        setLogoErrorMessage('Unable to inspect selected SVG file.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
    }
    setSelectedLogoFile(file);
    setSelectedPreviewUrl(URL.createObjectURL(file));
    setPendingRestoreDefault(false);
  };

  const handleStageRestoreDefault = () => {
    setLogoErrorMessage(null);
    setLogoStatusMessage(null);
    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
    }
    setSelectedLogoFile(null);
    setSelectedPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setPendingRestoreDefault(true);
  };

  const hasPendingLogoChanges = Boolean(selectedLogoFile) || pendingRestoreDefault;

  const handleSave = async () => {
    setLogoErrorMessage(null);
    setLogoStatusMessage(null);

    if (selectedLogoFile) {
      setIsSaving(true);
      setUploadProgress(5);
      try {
        const uploaded = await mediaApi.uploadBrandingLogo(
          selectedLogoFile,
          (percent) => setUploadProgress(percent),
          'Escapde Travels Brand Logo',
        );
        const updated = await siteSettingsApi.updateLogo(uploaded.media.url);
        setSavedLogoUrl(updated.settings.logoUrl ?? uploaded.media.url);
        setLogoUpdatedAt(updated.settings.updatedAt ?? new Date().toISOString());
        clearPendingLogoSelection();
        setLogoStatusMessage('New logo uploaded and published across the public website.');
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2500);
      } catch (err) {
        setLogoErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Failed to upload and save the new logo. Previous logo remains active.',
        );
      } finally {
        setIsSaving(false);
        setUploadProgress(null);
      }
      return;
    }

    if (pendingRestoreDefault) {
      setIsSaving(true);
      try {
        const updated = await siteSettingsApi.updateLogo(null);
        setSavedLogoUrl(updated.settings.logoUrl ?? null);
        setLogoUpdatedAt(updated.settings.updatedAt ?? new Date().toISOString());
        setPendingRestoreDefault(false);
        setLogoStatusMessage('Restored the default Escapde Travels logo on the public website.');
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2500);
      } catch (err) {
        setLogoErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Failed to restore the default logo. Previous logo remains active.',
        );
      } finally {
        setIsSaving(false);
      }
      return;
    }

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
              Website Content Management
            </h2>
            <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-xs font-semibold text-[#915C27] border border-[#E8CDA9]">
              Live Public Sections
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Configure copy, hero messages, curated collections, traveler reviews and FAQ guides on the public site.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <>
              <Upload className="h-4 w-4 animate-pulse" />
              <span>
                {uploadProgress !== null ? `Saving Logo (${uploadProgress}%)` : 'Saving...'}
              </span>
            </>
          ) : isSaved ? (
            <>
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>Published Changes!</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save & Publish</span>
            </>
          )}
        </button>
      </div>

      {/* Tabs navigation */}
      <div className="flex items-center gap-2 border-b border-[#DDD6CB] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('hero')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'hero'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Layout className="h-4 w-4" />
          <span>Hero Banner</span>
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'about'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Compass className="h-4 w-4" />
          <span>About Escapde</span>
        </button>
        <button
          onClick={() => setActiveTab('testimonials')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'testimonials'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Star className="h-4 w-4" />
          <span>Testimonials ({testimonials.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('faq')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'faq'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>FAQ Section ({faqs.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('logo')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'logo'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>Logo</span>
        </button>
      </div>

      {/* Content Form Body */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-6 space-y-6 shadow-xs">
        {/* Tab 1: Hero */}
        {activeTab === 'hero' && (
          <div className="space-y-4 max-w-3xl">
            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Hero Pill Badge Text
              </label>
              <input
                type="text"
                value={heroContent.badgeText}
                onChange={(e) => setHeroContent({ ...heroContent, badgeText: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Main Headline (H1)
              </label>
              <input
                type="text"
                value={heroContent.headline}
                onChange={(e) => setHeroContent({ ...heroContent, headline: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-sm font-bold text-[#29271F] font-display transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Supporting Subheadline
              </label>
              <textarea
                rows={3}
                value={heroContent.subheadline}
                onChange={(e) => setHeroContent({ ...heroContent, subheadline: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                  Primary CTA Button Label
                </label>
                <input
                  type="text"
                  value={heroContent.primaryCta}
                  onChange={(e) => setHeroContent({ ...heroContent, primaryCta: e.target.value })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                  Secondary CTA Button Label
                </label>
                <input
                  type="text"
                  value={heroContent.secondaryCta}
                  onChange={(e) => setHeroContent({ ...heroContent, secondaryCta: e.target.value })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: About Escapde */}
        {activeTab === 'about' && (
          <div className="space-y-4 max-w-3xl">
            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Section Heading
              </label>
              <input
                type="text"
                value={aboutContent.title}
                onChange={(e) => setAboutContent({ ...aboutContent, title: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-sm font-bold text-[#29271F] font-display transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Brand Story Paragraph
              </label>
              <textarea
                rows={4}
                value={aboutContent.story}
                onChange={(e) => setAboutContent({ ...aboutContent, story: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#514A41] leading-relaxed transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Planning Philosophy
              </label>
              <textarea
                rows={3}
                value={aboutContent.philosophy}
                onChange={(e) => setAboutContent({ ...aboutContent, philosophy: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#514A41] leading-relaxed transition-all"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Testimonials */}
        {activeTab === 'testimonials' && (
          <div className="space-y-4 max-w-3xl">
            <div className="space-y-3">
              {testimonials.map((t) => (
                <div key={t.id} className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[#29271F] text-xs">{t.author}</h4>
                      <p className="text-[11px] text-[#915C27] font-semibold">{t.trip} • {t.location}</p>
                    </div>
                    <div className="flex text-[#D4AF6A] text-sm">
                      {'★'.repeat(t.rating)}
                    </div>
                  </div>
                  <p className="text-xs text-[#514A41] italic leading-relaxed">"{t.quote}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: FAQ */}
        {activeTab === 'faq' && (
          <div className="space-y-4 max-w-3xl">
            <div className="space-y-3">
              {faqs.map((faq) => (
                <div key={faq.id} className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-1.5">
                  <h4 className="font-bold text-[#29271F] text-xs flex items-center gap-2">
                    <span className="text-[#915C27] font-extrabold">Q:</span> {faq.question}
                  </h4>
                  <p className="text-xs text-[#514A41] leading-relaxed pl-5">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Website Logo */}
        {activeTab === 'logo' && (
          <div className="space-y-5 max-w-3xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8E2D8] pb-4">
              <div>
                <h3 className="text-sm font-bold text-[#29271F] font-display">
                  Public Website Logo
                </h3>
                <p className="text-xs text-[#746B60] mt-0.5">
                  Displayed in the desktop header, mobile header, and footer across the public website.
                </p>
              </div>
              <Badge variant={savedLogoUrl ? 'olive' : 'bronze'} size="sm">
                {savedLogoUrl ? 'Custom Logo Active' : 'Default Logo Active'}
              </Badge>
            </div>

            {logoErrorMessage && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-4 py-3 text-xs text-[#A33E32]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{logoErrorMessage}</span>
              </div>
            )}

            {logoStatusMessage && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D4DFB1] bg-[#F6F8EF] px-4 py-3 text-xs text-[#505C28]">
                <Check className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{logoStatusMessage}</span>
              </div>
            )}

            {isSaving && uploadProgress !== null && (
              <div className="space-y-1.5 rounded-xl border border-[#E8CDA9] bg-[#FBF6EF] p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#915C27]">
                  <span>
                    {uploadProgress < 95
                      ? 'Uploading logo to ImageKit...'
                      : 'Activating logo on website...'}
                  </span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8CDA9]/60">
                  <div
                    className="h-full rounded-full bg-[#915C27] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Current Active Logo Preview */}
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#514A41] uppercase tracking-wider">
                  Current Active Logo Preview
                </span>
                {savedLogoUrl && (
                  <span className="text-[11px] text-[#746B60] truncate max-w-[260px]">
                    Synced via Site Settings
                  </span>
                )}
              </div>

              {loadingLogo ? (
                <div className="h-24 flex items-center justify-center text-xs text-[#746B60]">
                  Loading active logo...
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Light checkerboard preview (shows transparency clearly) */}
                  <div className="rounded-xl border border-[#DDD6CB] bg-[radial-gradient(#E5DED2_1px,transparent_1px)] [background-size:10px_10px] bg-[#FFFDFC] p-4 flex flex-col items-center justify-center gap-2 min-h-[112px]">
                    <img
                      src={resolveAdminPreviewLogoSrc(savedLogoUrl, logoUpdatedAt)}
                      alt="Current Escapde Travels Website Logo"
                      className={
                        savedLogoUrl
                          ? 'max-h-14 w-auto max-w-[200px] object-contain'
                          : 'h-12 w-12 rounded-xl object-cover border border-[#DDD6CB]'
                      }
                    />
                    <span className="text-[10px] font-medium text-[#746B60]">
                      Light Surface Preview
                    </span>
                  </div>

                  {/* Public website emerald header preview */}
                  <div className="rounded-xl border border-[#173d38] bg-[#123a36] p-4 flex flex-col items-center justify-center gap-2 min-h-[112px]">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveAdminPreviewLogoSrc(savedLogoUrl, logoUpdatedAt)}
                        alt="Escapde Travels Header Preview"
                        className={
                          savedLogoUrl
                            ? 'max-h-10 w-auto max-w-[140px] object-contain'
                            : 'h-10 w-10 rounded-xl object-cover border border-[#d8c9a7]/30'
                        }
                      />
                      <div className="leading-none text-white">
                        <span className="font-display block text-lg tracking-tight">Escapde</span>
                        <span className="block text-[8px] font-semibold uppercase tracking-[0.3em] text-[#d8c9a7]">
                          Travels
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-white/60">
                      Header / Footer Surface Preview
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Staged Unsaved Preview */}
            {hasPendingLogoChanges && (
              <div className="rounded-2xl border border-[#E8CDA9] bg-[#FBF6EF] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#915C27] uppercase tracking-wider">
                      {pendingRestoreDefault
                        ? 'Pending Restore: Default Logo Preview'
                        : 'Selected Logo Preview (Unsaved)'}
                    </span>
                    <p className="text-[11px] text-[#746B60] mt-0.5">
                      {pendingRestoreDefault
                        ? 'Click "Save & Publish" above to restore the default brand emblem.'
                        : `${selectedLogoFile?.name} (${Math.max(
                            1,
                            Math.round((selectedLogoFile?.size || 0) / 1024),
                          )} KB) — Click "Save & Publish" above to apply.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearPendingLogoSelection}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#514A41] hover:bg-[#FAF8F4] disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Discard</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#E8CDA9] bg-[#FFFDFC] p-4 flex items-center justify-center min-h-[96px]">
                    <img
                      src={pendingRestoreDefault ? '/logo.jpg' : selectedPreviewUrl || '/logo.jpg'}
                      alt="Selected logo preview"
                      className={
                        pendingRestoreDefault
                          ? 'h-12 w-12 rounded-xl object-cover border border-[#DDD6CB]'
                          : 'max-h-14 w-auto max-w-[200px] object-contain'
                      }
                    />
                  </div>
                  <div className="rounded-xl border border-[#173d38] bg-[#123a36] p-4 flex items-center justify-center min-h-[96px]">
                    <img
                      src={pendingRestoreDefault ? '/logo.jpg' : selectedPreviewUrl || '/logo.jpg'}
                      alt="Selected logo dark preview"
                      className={
                        pendingRestoreDefault
                          ? 'h-10 w-10 rounded-xl object-cover border border-[#d8c9a7]/30'
                          : 'max-h-10 w-auto max-w-[140px] object-contain'
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Upload & Restore Actions */}
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#29271F]">
                  {savedLogoUrl ? 'Replace or Restore Website Logo' : 'Upload a Custom Website Logo'}
                </p>
                <p className="text-[11px] text-[#746B60]">
                  Supported formats: PNG, JPG/JPEG, WebP, or SVG · Maximum file size: 5 MB.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoFileChange}
                  className="hidden"
                  aria-label="Select logo file"
                />
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3.5 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] transition-colors disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {savedLogoUrl || selectedLogoFile ? 'Replace Logo' : 'Upload New Logo'}
                  </span>
                </button>

                {(savedLogoUrl || selectedLogoFile) && !pendingRestoreDefault && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleStageRestoreDefault}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3.5 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore Default Logo</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
