import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Compass,
  Edit3,
  ExternalLink,
  Globe,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog';
import {
  CUSTOM_SOCIAL_ICON_OPTIONS,
  PREDEFINED_SOCIAL_PLATFORMS,
  SocialPlatformIcon,
} from '../components/settings/SocialPlatformIcon';
import { Badge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { useAdminStats } from '../context/AdminStatsContext';
import { useAuth } from '../context/AuthContext';
import { INITIAL_WEBSITE_SETTINGS } from '../data/travel-data';
import {
  ApiError,
  mediaApi,
  siteSettingsApi,
  type ApiSocialLink,
} from '../lib/api';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
]);
const ALLOWED_LOGO_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];

const PLATFORM_ALIASES: Record<string, string> = {
  twitter: 'x',
  'x-twitter': 'x',
  xtwitter: 'x',
  'x (twitter)': 'x',
  yt: 'youtube',
  ig: 'instagram',
  fb: 'facebook',
  wa: 'whatsapp',
};

function normalizePlatformKey(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (PLATFORM_ALIASES[lower]) return PLATFORM_ALIASES[lower];
  const slug = lower
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return PLATFORM_ALIASES[slug] || slug;
}

function isValidHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\s\u0000-\u001F\u007F]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return Boolean(parsed.hostname && parsed.hostname.includes('.'));
  } catch {
    return false;
  }
}

function mergeSocialLinksWithPredefined(savedLinks: unknown): ApiSocialLink[] {
  const list = Array.isArray(savedLinks) ? (savedLinks as ApiSocialLink[]) : [];
  const merged: ApiSocialLink[] = [];
  const seen = new Set<string>();

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const platform = normalizePlatformKey(item.platform || item.name || '');
    if (!platform || seen.has(platform)) continue;
    seen.add(platform);

    const predefined = PREDEFINED_SOCIAL_PLATFORMS.find((p) => p.platform === platform);
    merged.push({
      id: item.id || platform,
      platform,
      name: predefined ? predefined.name : item.name || platform,
      url: typeof item.url === 'string' ? item.url : '',
      icon: predefined ? predefined.icon : item.icon || 'globe',
      enabled: Boolean(item.enabled),
      order: typeof item.order === 'number' ? item.order : merged.length + 1,
      isCustom: predefined ? false : item.isCustom !== false,
    });
  }

  for (const predefined of PREDEFINED_SOCIAL_PLATFORMS) {
    if (!seen.has(predefined.platform)) {
      seen.add(predefined.platform);
      merged.push({
        id: predefined.platform,
        platform: predefined.platform,
        name: predefined.name,
        url: '',
        icon: predefined.icon,
        enabled: false,
        order: merged.length + 1,
        isCustom: false,
      });
    }
  }

  return merged
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx + 1 }));
}

function resolveAdminPreviewLogoSrc(url: string | null, updatedAt: string | null): string {
  if (!url) return '/logo.jpg';
  if (!updatedAt) return url;
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${ts}`;
}

interface CustomSocialDraft {
  id?: string;
  name: string;
  url: string;
  icon: string;
  enabled: boolean;
}

export const WebsiteSettings: React.FC = () => {
  const { refreshStats } = useAdminStats();
  const { hasAnyPermission } = useAuth();
  const canEditSettings = hasAnyPermission([
    ['website_settings', 'edit'],
    ['website_settings', 'manage'],
  ]);
  const [settings, setSettings] = useState({
    brandName: INITIAL_WEBSITE_SETTINGS.brandName,
    tagline: INITIAL_WEBSITE_SETTINGS.tagline,
    phone: INITIAL_WEBSITE_SETTINGS.phone,
    email: INITIAL_WEBSITE_SETTINGS.email,
    instagram: INITIAL_WEBSITE_SETTINGS.instagram,
    address: INITIAL_WEBSITE_SETTINGS.address,
    whatsapp: INITIAL_WEBSITE_SETTINGS.whatsapp,
    businessHours: INITIAL_WEBSITE_SETTINGS.businessHours,
    defaultSeoTitle: INITIAL_WEBSITE_SETTINGS.defaultSeoTitle,
    defaultSeoDescription: INITIAL_WEBSITE_SETTINGS.defaultSeoDescription,
    homePageDestinationLimit: 6,
  });

  const [socialLinks, setSocialLinks] = useState<ApiSocialLink[]>(() =>
    mergeSocialLinksWithPredefined([]),
  );
  const [socialErrors, setSocialErrors] = useState<Record<string, string>>({});
  const [customDrawerOpen, setCustomDrawerOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState<CustomSocialDraft>({
    name: '',
    url: '',
    icon: 'globe',
    enabled: true,
  });
  const [customFormError, setCustomFormError] = useState<string | null>(null);
  const [deleteSocialTarget, setDeleteSocialTarget] = useState<ApiSocialLink | null>(null);

  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savedLogoUrl, setSavedLogoUrl] = useState<string | null>(null);
  const [logoUpdatedAt, setLogoUpdatedAt] = useState<string | null>(null);
  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | null>(null);
  const [pendingRestoreDefault, setPendingRestoreDefault] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    siteSettingsApi
      .get()
      .then((res) => {
        if (!mounted || !res.settings) return;
        const s = res.settings;
        setSettings({
          brandName: s.brandName || INITIAL_WEBSITE_SETTINGS.brandName,
          tagline: s.tagline || INITIAL_WEBSITE_SETTINGS.tagline,
          phone: s.phone || INITIAL_WEBSITE_SETTINGS.phone,
          email: s.email || INITIAL_WEBSITE_SETTINGS.email,
          instagram: s.instagram || INITIAL_WEBSITE_SETTINGS.instagram,
          address: s.address || INITIAL_WEBSITE_SETTINGS.address,
          whatsapp: s.whatsapp ?? '',
          businessHours: s.businessHours ?? '',
          defaultSeoTitle: s.defaultSeoTitle ?? '',
          defaultSeoDescription: s.defaultSeoDescription ?? '',
          homePageDestinationLimit: s.homePageDestinationLimit || 6,
        });
        setSocialLinks(mergeSocialLinksWithPredefined(s.socialLinks));
        setSavedLogoUrl(s.logoUrl ?? null);
        setLogoUpdatedAt(s.updatedAt ?? null);
      })
      .catch((err) => {
        if (!mounted) return;
        setErrorMessage(
          err instanceof ApiError ? err.message : 'Unable to load saved website settings.',
        );
      })
      .finally(() => {
        if (mounted) setLoadingSettings(false);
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
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_LOGO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = file.type ? ALLOWED_LOGO_TYPES.has(file.type.toLowerCase()) : hasValidExt;
    if (!hasValidExt || !hasValidMime) {
      setErrorMessage('Please upload a PNG, JPG/JPEG, WebP, or SVG logo file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size === 0 || file.size > MAX_LOGO_BYTES) {
      setErrorMessage('Logo file must be 5 MB or smaller.');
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
          setErrorMessage('Selected SVG contains unsafe or invalid markup and cannot be used.');
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }
      } catch {
        setErrorMessage('Unable to inspect selected SVG file.');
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
    setErrorMessage(null);
    setStatusMessage(null);
    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
    }
    setSelectedLogoFile(null);
    setSelectedPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setPendingRestoreDefault(true);
  };

  const hasPendingLogoChanges = Boolean(selectedLogoFile) || pendingRestoreDefault;

  // -------------------------
  // Social Media Links Handlers
  // -------------------------
  const handleSocialUrlChange = (id: string, nextUrl: string) => {
    setSocialLinks((prev) =>
      prev.map((link) => {
        if (link.id !== id) return link;
        const trimmed = nextUrl.trim();
        return {
          ...link,
          url: nextUrl,
          enabled: trimmed ? link.enabled : false,
        };
      }),
    );

    setSocialErrors((prev) => {
      const next = { ...prev };
      const trimmed = nextUrl.trim();
      if (!trimmed || isValidHttpUrl(trimmed)) {
        delete next[id];
      } else {
        next[id] = 'Enter a valid http:// or https:// profile URL.';
      }
      return next;
    });
  };

  const handleToggleSocialEnabled = (id: string) => {
    const target = socialLinks.find((l) => l.id === id);
    if (!target) return;

    if (!target.enabled) {
      const trimmed = target.url.trim();
      if (!trimmed || !isValidHttpUrl(trimmed)) {
        setSocialErrors((prev) => ({
          ...prev,
          [id]: `Enter a valid https:// URL for ${target.name} before enabling.`,
        }));
        return;
      }
    }

    setSocialErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    setSocialLinks((prev) =>
      prev.map((link) => (link.id === id ? { ...link, enabled: !link.enabled } : link)),
    );
  };

  const handleMoveSocialLink = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= socialLinks.length) return;
    const reordered = [...socialLinks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setSocialLinks(reordered.map((item, idx) => ({ ...item, order: idx + 1 })));
  };

  const openAddCustomSocialDrawer = () => {
    setCustomFormError(null);
    setCustomDraft({
      name: '',
      url: '',
      icon: 'globe',
      enabled: true,
    });
    setCustomDrawerOpen(true);
  };

  const openEditCustomSocialDrawer = (item: ApiSocialLink) => {
    setCustomFormError(null);
    setCustomDraft({
      id: item.id,
      name: item.name,
      url: item.url,
      icon: item.icon || 'globe',
      enabled: item.enabled,
    });
    setCustomDrawerOpen(true);
  };

  const handleSaveCustomSocialDrawer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customDraft.name.trim();
    const cleanUrl = customDraft.url.trim();
    if (!cleanName) {
      setCustomFormError('Platform name is required.');
      return;
    }

    const platformSlug = normalizePlatformKey(cleanName);
    if (!platformSlug) {
      setCustomFormError('Enter a valid platform name.');
      return;
    }

    const duplicate = socialLinks.find(
      (link) => link.platform === platformSlug && link.id !== customDraft.id,
    );
    if (duplicate) {
      setCustomFormError(
        `A social link for "${duplicate.name}" already exists. Edit the existing entry instead.`,
      );
      return;
    }

    if (customDraft.enabled && !cleanUrl) {
      setCustomFormError('Profile URL is required when the link is enabled.');
      return;
    }

    if (cleanUrl && !isValidHttpUrl(cleanUrl)) {
      setCustomFormError('Only valid http:// or https:// profile URLs are allowed.');
      return;
    }

    if (customDraft.id) {
      setSocialLinks((prev) =>
        prev.map((link) =>
          link.id === customDraft.id
            ? {
                ...link,
                platform: platformSlug,
                name: cleanName,
                url: cleanUrl,
                icon: customDraft.icon,
                enabled: Boolean(customDraft.enabled && cleanUrl),
              }
            : link,
        ),
      );
      setSocialErrors((prev) => {
        const next = { ...prev };
        if (customDraft.id) delete next[customDraft.id];
        return next;
      });
    } else {
      const newEntry: ApiSocialLink = {
        id: `custom-${platformSlug}-${Date.now()}`,
        platform: platformSlug,
        name: cleanName,
        url: cleanUrl,
        icon: customDraft.icon,
        enabled: Boolean(customDraft.enabled && cleanUrl),
        order: socialLinks.length + 1,
        isCustom: true,
      };
      setSocialLinks((prev) => [...prev, newEntry]);
    }

    setCustomDrawerOpen(false);
  };

  const handleConfirmDeleteSocialLink = () => {
    if (!deleteSocialTarget) return;
    setSocialLinks((prev) =>
      prev
        .filter((link) => link.id !== deleteSocialTarget.id)
        .map((item, idx) => ({ ...item, order: idx + 1 })),
    );
    setSocialErrors((prev) => {
      const next = { ...prev };
      delete next[deleteSocialTarget.id];
      return next;
    });
    setDeleteSocialTarget(null);
  };

  const validateAllSocialLinks = (): boolean => {
    const errors: Record<string, string> = {};
    for (const link of socialLinks) {
      const trimmed = link.url.trim();
      if (link.enabled && !trimmed) {
        errors[link.id] = `Enter a valid https:// URL for ${link.name} or disable it.`;
      } else if (trimmed && !isValidHttpUrl(trimmed)) {
        errors[link.id] = `Invalid URL for ${link.name}. Use http:// or https://.`;
      }
    }
    setSocialErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorMessage(Object.values(errors)[0]);
      return false;
    }
    return true;
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!validateAllSocialLinks()) {
      return;
    }

    setIsSaving(true);

    try {
      let nextLogoUrl: string | null | undefined = undefined;

      if (selectedLogoFile) {
        setUploadProgress(5);
        const uploaded = await mediaApi.uploadBrandingLogo(
          selectedLogoFile,
          (percent) => setUploadProgress(percent),
          `${settings.brandName || 'Escapde Travels'} Brand Logo`,
        );
        nextLogoUrl = uploaded.media.url;
      } else if (pendingRestoreDefault) {
        nextLogoUrl = null;
      }

      const normalizedSocialPayload: ApiSocialLink[] = socialLinks.map((link, idx) => ({
        ...link,
        url: link.url.trim(),
        order: idx + 1,
      }));

      const updated = await siteSettingsApi.update({
        ...(nextLogoUrl !== undefined ? { logoUrl: nextLogoUrl } : {}),
        brandName: settings.brandName.trim() || INITIAL_WEBSITE_SETTINGS.brandName,
        tagline: settings.tagline.trim() || INITIAL_WEBSITE_SETTINGS.tagline,
        phone: settings.phone.trim() || INITIAL_WEBSITE_SETTINGS.phone,
        email: settings.email.trim() || INITIAL_WEBSITE_SETTINGS.email,
        instagram: settings.instagram.trim() || INITIAL_WEBSITE_SETTINGS.instagram,
        address: settings.address.trim() || INITIAL_WEBSITE_SETTINGS.address,
        whatsapp: settings.whatsapp.trim() || null,
        businessHours: settings.businessHours.trim() || null,
        defaultSeoTitle: settings.defaultSeoTitle.trim() || null,
        defaultSeoDescription: settings.defaultSeoDescription.trim() || null,
        socialLinks: normalizedSocialPayload,
      });

      const s = updated.settings;
      setSocialLinks(mergeSocialLinksWithPredefined(s.socialLinks));
      setSavedLogoUrl(s.logoUrl ?? null);
      setLogoUpdatedAt(s.updatedAt ?? new Date().toISOString());

      if (selectedLogoFile) {
        clearPendingLogoSelection();
        refreshStats();
        setStatusMessage('Brand logo uploaded and website settings saved.');
      } else if (pendingRestoreDefault) {
        setPendingRestoreDefault(false);
        setStatusMessage('Default brand logo restored and website settings saved.');
      } else {
        setStatusMessage('Website, brand, and social media settings saved.');
      }

      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Failed to save website settings. Previous configuration remains active.',
      );
    } finally {
      setIsSaving(false);
      setUploadProgress(null);
    }
  };

  const enabledValidSocialLinks = socialLinks.filter(
    (link) => link.enabled && isValidHttpUrl(link.url),
  );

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
            Global brand identity, logo &amp; social links management, contact channels, and default SEO metadata.
          </p>
        </div>

        {canEditSettings && (
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={isSaving || loadingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <Upload className="h-4 w-4 animate-pulse" />
                <span>
                  {uploadProgress !== null ? `Uploading Logo (${uploadProgress}%)` : 'Saving...'}
                </span>
              </>
            ) : isSaved ? (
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
        )}
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-4 py-3 text-xs text-[#A33E32]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#D4DFB1] bg-[#F6F8EF] px-4 py-3 text-xs text-[#505C28]">
          <Check className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Brand & Identity Card */}
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-5 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#915C27]" />
              <h3 className="text-sm font-bold text-[#29271F] font-display">
                Brand Identity
              </h3>
            </div>
            <Badge variant={savedLogoUrl ? 'olive' : 'bronze'} size="sm">
              {savedLogoUrl ? 'Custom Logo Active' : 'Default Logo Active'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Public Website Logo Management */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider">
                  Official Brand Logo & Emblem
                </label>
                {savedLogoUrl && (
                  <span className="text-[11px] text-[#746B60]">
                    Synced to Public Header & Footer
                  </span>
                )}
              </div>

              {isSaving && uploadProgress !== null && (
                <div className="space-y-1.5 rounded-xl border border-[#E8CDA9] bg-[#FBF6EF] p-3">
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

              {loadingSettings ? (
                <div className="h-24 flex items-center justify-center rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] text-xs text-[#746B60]">
                  Loading active brand logo...
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#DDD6CB] bg-[radial-gradient(#E5DED2_1px,transparent_1px)] [background-size:10px_10px] bg-[#FFFDFC] p-3.5 flex flex-col items-center justify-center gap-1.5 min-h-[100px]">
                    <img
                      src={resolveAdminPreviewLogoSrc(savedLogoUrl, logoUpdatedAt)}
                      alt="Current Escapde Travels Website Logo"
                      className={
                        savedLogoUrl
                          ? 'max-h-12 w-auto max-w-[180px] object-contain'
                          : 'h-12 w-12 rounded-xl object-cover border border-[#DDD6CB]'
                      }
                    />
                    <span className="text-[10px] font-medium text-[#746B60]">
                      Light Surface Preview
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#173d38] bg-[#123a36] p-3.5 flex flex-col items-center justify-center gap-1.5 min-h-[100px]">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={resolveAdminPreviewLogoSrc(savedLogoUrl, logoUpdatedAt)}
                        alt="Escapde Travels Header Preview"
                        className={
                          savedLogoUrl
                            ? 'max-h-9 w-auto max-w-[130px] object-contain'
                            : 'h-9 w-9 rounded-xl object-cover border border-[#d8c9a7]/30'
                        }
                      />
                      <div className="leading-none text-white">
                        <span className="font-display block text-base tracking-tight">Escapde</span>
                        <span className="block text-[7px] font-semibold uppercase tracking-[0.3em] text-[#d8c9a7]">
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

              {/* Staged Unsaved Logo Preview */}
              {hasPendingLogoChanges && (
                <div className="rounded-xl border border-[#E8CDA9] bg-[#FBF6EF] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#915C27] uppercase tracking-wider">
                        {pendingRestoreDefault
                          ? 'Pending Restore: Default Logo Preview'
                          : 'Selected Logo Preview (Unsaved)'}
                      </span>
                      <p className="text-[11px] text-[#746B60] mt-0.5">
                        {pendingRestoreDefault
                          ? 'Click "Save Settings" above to restore the default brand emblem.'
                          : `${selectedLogoFile?.name} (${Math.max(
                              1,
                              Math.round((selectedLogoFile?.size || 0) / 1024),
                            )} KB) — Click "Save Settings" above to publish.`}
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#E8CDA9] bg-[#FFFDFC] p-3 flex items-center justify-center min-h-[76px]">
                      <img
                        src={pendingRestoreDefault ? '/logo.jpg' : selectedPreviewUrl || '/logo.jpg'}
                        alt="Selected logo preview"
                        className={
                          pendingRestoreDefault
                            ? 'h-11 w-11 rounded-xl object-cover border border-[#DDD6CB]'
                            : 'max-h-12 w-auto max-w-[180px] object-contain'
                        }
                      />
                    </div>
                    <div className="rounded-xl border border-[#173d38] bg-[#123a36] p-3 flex items-center justify-center min-h-[76px]">
                      <img
                        src={pendingRestoreDefault ? '/logo.jpg' : selectedPreviewUrl || '/logo.jpg'}
                        alt="Selected logo dark preview"
                        className={
                          pendingRestoreDefault
                            ? 'h-9 w-9 rounded-xl object-cover border border-[#d8c9a7]/30'
                            : 'max-h-9 w-auto max-w-[130px] object-contain'
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Upload / Replace / Restore Actions */}
              <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#29271F]">
                    {savedLogoUrl ? 'Replace or Restore Website Logo' : 'Upload a Custom Website Logo'}
                  </p>
                  <p className="text-[11px] text-[#746B60] mt-0.5">
                    PNG, JPG/JPEG, WebP, or SVG · Max 5 MB · ImageKit branding folder.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3 py-1.5 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] transition-colors disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{savedLogoUrl || selectedLogoFile ? 'Replace Logo' : 'Upload New Logo'}</span>
                  </button>

                  {(savedLogoUrl || selectedLogoFile) && !pendingRestoreDefault && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleStageRestoreDefault}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restore Default</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Brand Text Fields */}
            <div className="space-y-4">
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
          </div>

          {/* Social Media Links Subsection */}
          <div className="border-t border-[#E8E2D8] pt-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-[#915C27]" />
                  <h4 className="text-sm font-bold text-[#29271F] font-display">
                    Social Media Links
                  </h4>
                  <Badge variant={enabledValidSocialLinks.length > 0 ? 'olive' : 'bronze'} size="sm">
                    {enabledValidSocialLinks.length} Enabled
                  </Badge>
                </div>
                <p className="text-[11px] text-[#746B60] mt-0.5">
                  Configure, reorder, and toggle profile links displayed on the public website.
                </p>
              </div>

              <button
                type="button"
                onClick={openAddCustomSocialDrawer}
                disabled={isSaving || loadingSettings}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3.5 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] transition-colors disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Social Link</span>
              </button>
            </div>

            {loadingSettings ? (
              <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-6 text-center text-xs text-[#746B60]">
                Loading social media links...
              </div>
            ) : (
              <div className="space-y-2.5">
                {socialLinks.map((link, idx) => {
                  const predefined = PREDEFINED_SOCIAL_PLATFORMS.find(
                    (p) => p.platform === link.platform,
                  );
                  const rowError = socialErrors[link.id];

                  return (
                    <div
                      key={link.id}
                      className={`rounded-xl border p-3 transition-colors ${
                        rowError
                          ? 'border-[#E5B8B0] bg-[#FCF0ED]/60'
                          : link.enabled
                            ? 'border-[#D4DFB1] bg-[#FAFBF7]'
                            : 'border-[#DDD6CB] bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center gap-3">
                        {/* Order & Platform Label */}
                        <div className="flex items-center gap-2.5 md:w-56 shrink-0">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSocialLink(idx, -1)}
                              title={`Move ${link.name} up`}
                              aria-label={`Move ${link.name} up`}
                              className="rounded-md border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-35"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === socialLinks.length - 1}
                              onClick={() => handleMoveSocialLink(idx, 1)}
                              title={`Move ${link.name} down`}
                              aria-label={`Move ${link.name} down`}
                              className="rounded-md border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-35"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] text-[#915C27]">
                            <SocialPlatformIcon icon={link.icon} className="h-4 w-4" />
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-[#29271F]">
                                {link.name}
                              </span>
                              {link.isCustom && (
                                <span className="rounded bg-[#FBF6EF] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#915C27] border border-[#E8CDA9]">
                                  Custom
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#746B60]">Order #{idx + 1}</span>
                          </div>
                        </div>

                        {/* URL Input */}
                        <div className="flex-1 min-w-0">
                          <input
                            type="url"
                            value={link.url}
                            onChange={(e) => handleSocialUrlChange(link.id, e.target.value)}
                            placeholder={
                              predefined?.placeholder || 'https://example.com/your-profile'
                            }
                            aria-label={`${link.name} profile URL`}
                            className={`w-full rounded-xl border bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F] placeholder:text-[#9A9185] transition-all ${
                              rowError ? 'border-[#C85A4B]' : 'border-[#8E8476]'
                            }`}
                          />
                        </div>

                        {/* Enable / Disable + Edit / Delete */}
                        <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={link.enabled}
                            aria-label={`${link.name} enabled toggle`}
                            onClick={() => handleToggleSocialEnabled(link.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                              link.enabled
                                ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28] hover:bg-[#EAF0D8]'
                                : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60] hover:bg-[#F2EEE7]'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                link.enabled ? 'bg-[#505C28]' : 'bg-[#B7AFA3]'
                              }`}
                            />
                            <span>{link.enabled ? 'Enabled' : 'Disabled'}</span>
                          </button>

                          {link.isCustom ? (
                            <div className="flex items-center gap-1 border-l border-[#DDD6CB] pl-2">
                              <button
                                type="button"
                                onClick={() => openEditCustomSocialDrawer(link)}
                                title={`Edit ${link.name}`}
                                aria-label={`Edit ${link.name}`}
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 text-[#514A41] hover:bg-[#F2EEE7]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteSocialTarget(link)}
                                title={`Delete ${link.name}`}
                                aria-label={`Delete ${link.name}`}
                                className="rounded-lg border border-[#E5B8B0] bg-[#FCF0ED] p-1.5 text-[#A33E32] hover:bg-[#F7DDD8]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : link.url ? (
                            <button
                              type="button"
                              onClick={() => handleSocialUrlChange(link.id, '')}
                              title={`Clear ${link.name} URL`}
                              aria-label={`Clear ${link.name} URL`}
                              className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 text-[#746B60] hover:bg-[#F2EEE7]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {rowError && (
                        <p className="mt-1.5 text-[11px] font-medium text-[#A33E32] md:pl-[14.75rem]">
                          {rowError}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Enabled Social Links Live Preview */}
            <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                  Public Website Social Preview
                </span>
                <span className="text-[11px] text-[#746B60]">
                  {enabledValidSocialLinks.length > 0
                    ? `${enabledValidSocialLinks.length} active link(s) will appear publicly`
                    : 'No active links — social group hidden publicly'}
                </span>
              </div>

              {enabledValidSocialLinks.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {enabledValidSocialLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.url.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#173d38]/20 bg-[#123a36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#194c47] transition-colors"
                    >
                      <SocialPlatformIcon icon={link.icon} className="h-3.5 w-3.5 text-[#d8c9a7]" />
                      <span>{link.name}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#746B60]">
                  Add a valid profile URL and toggle any platform to <strong>Enabled</strong>, then click{' '}
                  <strong>Save Settings</strong> to publish.
                </p>
              )}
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
              WhatsApp Number (Optional)
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
              <input
                type="text"
                value={settings.whatsapp}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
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

        {/* Office Address & SEO Column */}
        <div className="space-y-6">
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
        </div>
      </form>

      {/* Add / Edit Custom Social Link Drawer */}
      <Drawer
        isOpen={customDrawerOpen}
        onClose={() => setCustomDrawerOpen(false)}
        title={customDraft.id ? 'Edit Custom Social Link' : 'Add Custom Social Link'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveCustomSocialDrawer} className="space-y-4">
          {customFormError && (
            <div className="rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-3.5 py-2.5 text-xs text-[#A33E32]">
              {customFormError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Platform Name *
            </label>
            <input
              type="text"
              required
              value={customDraft.name}
              onChange={(e) => setCustomDraft({ ...customDraft, name: e.target.value })}
              placeholder="e.g. Tripadvisor, Snapchat, Substack"
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Profile URL *
            </label>
            <input
              type="url"
              value={customDraft.url}
              onChange={(e) => setCustomDraft({ ...customDraft, url: e.target.value })}
              placeholder="https://www.tripadvisor.com/..."
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
            <p className="mt-1 text-[11px] text-[#746B60]">
              Only http:// or https:// profile URLs are allowed.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1.5">
              Icon
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CUSTOM_SOCIAL_ICON_OPTIONS.map((option) => {
                const selected = customDraft.icon === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setCustomDraft({ ...customDraft, icon: option.id })}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition-colors ${
                      selected
                        ? 'border-[#915C27] bg-[#FBF6EF] text-[#915C27]'
                        : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#514A41] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <SocialPlatformIcon icon={option.id} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#29271F]">Enable on Public Website</span>
              <p className="text-[11px] text-[#746B60]">
                Save Settings after adding to publish on the website.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomDraft({ ...customDraft, enabled: !customDraft.enabled })}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                customDraft.enabled
                  ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
                  : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60]'
              }`}
            >
              {customDraft.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
            <button
              type="button"
              onClick={() => setCustomDrawerOpen(false)}
              className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{customDraft.id ? 'Update Link' : 'Add Link'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* Delete Custom Social Link Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteSocialTarget)}
        onClose={() => setDeleteSocialTarget(null)}
        onConfirm={handleConfirmDeleteSocialLink}
        title="Delete Custom Social Link"
        message={
          deleteSocialTarget
            ? `Remove "${deleteSocialTarget.name}" from your social media links list? Click "Save Settings" afterwards to persist this change.`
            : ''
        }
        confirmLabel="Remove Link"
        variant="danger"
      />
    </div>
  );
};
