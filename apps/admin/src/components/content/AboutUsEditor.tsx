import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Compass,
  Eye,
  Globe,
  Image as ImageIcon,
  Layers,
  Layout,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ConfirmationDialog } from '../destinations/ConfirmationDialog';
import { VisibilityToggle } from '../destinations/VisibilityToggle';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  ApiError,
  mediaApi,
  type ApiAboutApproachItem,
  type ApiAboutServiceItem,
  type ApiAboutStoryParagraph,
  type ApiAboutUsContent,
  type ApiAboutUsState,
  type ApiMedia,
} from '../../lib/api';

interface AboutUsEditorProps {
  aboutState: ApiAboutUsState;
  draft: ApiAboutUsContent;
  onChange: (next: ApiAboutUsContent) => void;
  mediaLibrary: ApiMedia[];
  onMediaUploaded: (media: ApiMedia) => void;
  isSaving: boolean;
  onSaveDraft: () => Promise<void>;
  onPublish: () => Promise<void>;
  onDiscardDraft: () => Promise<void>;
}

export const AboutUsEditor: React.FC<AboutUsEditorProps> = ({
  aboutState,
  draft,
  onChange,
  mediaLibrary,
  onMediaUploaded,
  isSaving,
  onSaveDraft,
  onPublish,
  onDiscardDraft,
}) => {
  const [heroMediaPickerOpen, setHeroMediaPickerOpen] = useState(false);
  const [storyMediaPickerOpen, setStoryMediaPickerOpen] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<'hero' | 'story' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const heroUploadRef = useRef<HTMLInputElement | null>(null);
  const storyUploadRef = useRef<HTMLInputElement | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<'draft' | 'published'>('draft');
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'paragraph'; id: string; label: string }
    | { kind: 'approach'; id: string; label: string }
    | { kind: 'service'; id: string; label: string }
    | null
  >(null);

  const handleUploadImage = async (
    target: 'hero' | 'story',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingTarget(target);
    setUploadError(null);
    try {
      const { media } = await mediaApi.uploadFile(
        file,
        target === 'hero' ? 'About Us Hero Banner' : 'About Us Story Image',
        'general',
      );
      onMediaUploaded(media);
      if (target === 'hero') {
        onChange({
          ...draft,
          hero: { ...draft.hero, heroImageId: media.id, heroImage: media },
        });
        setHeroMediaPickerOpen(false);
      } else {
        onChange({
          ...draft,
          story: { ...draft.story, imageId: media.id, image: media },
        });
        setStoryMediaPickerOpen(false);
      }
    } catch (err) {
      setUploadError(err instanceof ApiError ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingTarget(null);
    }
  };

  // -------------------------
  // Story Paragraphs CRUD & Reorder
  // -------------------------
  const addStoryParagraph = () => {
    const next: ApiAboutStoryParagraph = {
      id: `story-p-${Date.now()}`,
      text: '',
      order: draft.story.paragraphs.length + 1,
      visible: true,
    };
    onChange({
      ...draft,
      story: {
        ...draft.story,
        paragraphs: [...draft.story.paragraphs, next],
      },
    });
  };

  const moveStoryParagraph = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.story.paragraphs.length) return;
    const copy = [...draft.story.paragraphs];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange({
      ...draft,
      story: {
        ...draft.story,
        paragraphs: copy.map((p, idx) => ({ ...p, order: idx + 1 })),
      },
    });
  };

  // -------------------------
  // Approach Cards CRUD & Reorder
  // -------------------------
  const addApproachCard = () => {
    const next: ApiAboutApproachItem = {
      id: `approach-${Date.now()}`,
      title: '',
      description: '',
      order: draft.approach.items.length + 1,
      visible: true,
    };
    onChange({
      ...draft,
      approach: {
        ...draft.approach,
        items: [...draft.approach.items, next],
      },
    });
  };

  const moveApproachCard = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.approach.items.length) return;
    const copy = [...draft.approach.items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange({
      ...draft,
      approach: {
        ...draft.approach,
        items: copy.map((item, idx) => ({ ...item, order: idx + 1 })),
      },
    });
  };

  // -------------------------
  // Services List CRUD & Reorder
  // -------------------------
  const addServiceItem = () => {
    const next: ApiAboutServiceItem = {
      id: `service-${Date.now()}`,
      text: '',
      order: draft.services.items.length + 1,
      visible: true,
    };
    onChange({
      ...draft,
      services: {
        ...draft.services,
        items: [...draft.services.items, next],
      },
    });
  };

  const moveServiceItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.services.items.length) return;
    const copy = [...draft.services.items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange({
      ...draft,
      services: {
        ...draft.services,
        items: copy.map((item, idx) => ({ ...item, order: idx + 1 })),
      },
    });
  };

  const confirmDeleteItem = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'paragraph') {
      const remaining = draft.story.paragraphs
        .filter((p) => p.id !== deleteTarget.id)
        .map((p, idx) => ({ ...p, order: idx + 1 }));
      onChange({ ...draft, story: { ...draft.story, paragraphs: remaining } });
    } else if (deleteTarget.kind === 'approach') {
      const remaining = draft.approach.items
        .filter((item) => item.id !== deleteTarget.id)
        .map((item, idx) => ({ ...item, order: idx + 1 }));
      onChange({ ...draft, approach: { ...draft.approach, items: remaining } });
    } else if (deleteTarget.kind === 'service') {
      const remaining = draft.services.items
        .filter((item) => item.id !== deleteTarget.id)
        .map((item, idx) => ({ ...item, order: idx + 1 }));
      onChange({ ...draft, services: { ...draft.services, items: remaining } });
    }
    setDeleteTarget(null);
  };

  const hasLocalEdits =
    JSON.stringify({
      ...draft,
      hero: { ...draft.hero, heroImage: null },
      story: { ...draft.story, image: null },
    }) !==
    JSON.stringify({
      ...aboutState.published,
      hero: { ...aboutState.published.hero, heroImage: null },
      story: { ...aboutState.published.story, image: null },
    });

  const isDirtyOrUnpublished = aboutState.hasUnpublishedChanges || hasLocalEdits;
  const previewData = previewMode === 'draft' ? draft : aboutState.published;

  return (
    <div className="space-y-6">
      {/* Status & Actions Bar */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#29271F] font-display">
              Public About Us Page (/about)
            </h3>
            <Badge variant={isDirtyOrUnpublished ? 'warning' : 'olive'} size="sm">
              {isDirtyOrUnpublished ? 'Unpublished Draft Changes' : 'Published & Live in Sync'}
            </Badge>
          </div>
          <p className="text-[11px] text-[#746B60]">
            {aboutState.publishedAt
              ? `Last published ${new Date(aboutState.publishedAt).toLocaleString()}. `
              : ''}
            Saving a draft updates Admin &amp; Preview only without changing the live `/about` page until you publish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPreviewMode('draft');
              setPreviewOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
          >
            <Eye className="h-3.5 w-3.5 text-[#915C27]" />
            <span>Preview Page</span>
          </button>

          {aboutState.hasUnpublishedChanges && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setDiscardDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Discard Draft</span>
            </button>
          )}

          <button
            type="button"
            disabled={isSaving}
            onClick={onSaveDraft}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3.5 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={onPublish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] shadow-xs disabled:opacity-50"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Save &amp; Publish</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-4 py-2.5 text-xs text-[#A33E32]">
          {uploadError}
        </div>
      )}

      {/* Section 1: About Us Page Hero */}
      <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
          <div className="flex items-center gap-2">
            <Layout className="h-4 w-4 text-[#915C27]" />
            <h4 className="text-sm font-bold text-[#29271F] font-display">
              1. Page Hero Section
            </h4>
          </div>
          <Badge variant="bronze" size="sm">Always Shown</Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Eyebrow Label
            </label>
            <input
              type="text"
              value={draft.hero.eyebrow}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Main Heading (H1)
            </label>
            <input
              type="text"
              value={draft.hero.title}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, title: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-sm font-bold text-[#29271F] font-display"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
            Introductory Copy
          </label>
          <textarea
            rows={2}
            value={draft.hero.copy}
            onChange={(e) =>
              onChange({ ...draft, hero: { ...draft.hero, copy: e.target.value } })
            }
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] leading-relaxed"
          />
        </div>

        {/* Optional Hero Background Image */}
        <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                Hero Background Image (Optional)
              </span>
              <p className="text-[11px] text-[#746B60] mt-0.5">
                {draft.hero.heroImage
                  ? `Selected: ${draft.hero.heroImage.filename}`
                  : 'Solid deep emerald hero background active (default).'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={heroUploadRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handleUploadImage('hero', e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setHeroMediaPickerOpen((open) => !open)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#8E8476] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-[#29271F]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#915C27]" />
                <span>Media Library</span>
              </button>
              <button
                type="button"
                disabled={uploadingTarget === 'hero'}
                onClick={() => heroUploadRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#915C27] bg-[#FBF6EF] px-2.5 py-1.5 text-xs font-semibold text-[#915C27]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingTarget === 'hero' ? 'Uploading...' : 'Upload'}</span>
              </button>
              {draft.hero.heroImageId && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      hero: { ...draft.hero, heroImageId: null, heroImage: null },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5B8B0] bg-[#FCF0ED] px-2.5 py-1.5 text-xs font-semibold text-[#A33E32]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          {draft.hero.heroImage?.url && (
            <img
              src={draft.hero.heroImage.url}
              alt={draft.hero.heroImage.alt || 'About Us Hero Image'}
              className="h-28 w-full max-w-sm rounded-xl object-cover border border-[#DDD6CB]"
            />
          )}

          {heroMediaPickerOpen && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] p-2">
              {mediaLibrary.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChange({
                      ...draft,
                      hero: { ...draft.hero, heroImageId: m.id, heroImage: m },
                    });
                    setHeroMediaPickerOpen(false);
                  }}
                  className={`overflow-hidden rounded border text-left ${
                    draft.hero.heroImageId === m.id
                      ? 'border-[#915C27] ring-2 ring-[#915C27]/30'
                      : 'border-[#DDD6CB]'
                  }`}
                >
                  <img src={m.url} alt={m.alt || m.filename} className="h-14 w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Our Story */}
      <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#915C27]" />
            <h4 className="text-sm font-bold text-[#29271F] font-display">2. Our Story Section</h4>
          </div>
          <VisibilityToggle
            visible={draft.story.visible}
            onChange={(next) => onChange({ ...draft, story: { ...draft.story, visible: next } })}
            ariaLabel="Toggle Our Story section visibility"
            size="sm"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Section Eyebrow
            </label>
            <input
              type="text"
              value={draft.story.eyebrow}
              onChange={(e) =>
                onChange({ ...draft, story: { ...draft.story, eyebrow: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Section Heading (H2)
            </label>
            <input
              type="text"
              value={draft.story.heading}
              onChange={(e) =>
                onChange({ ...draft, story: { ...draft.story, heading: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-sm font-bold text-[#29271F] font-display"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
              Story Paragraphs ({draft.story.paragraphs.length})
            </span>
            <button
              type="button"
              onClick={addStoryParagraph}
              className="inline-flex items-center gap-1 rounded-lg border border-[#915C27] bg-[#FBF6EF] px-2.5 py-1 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Paragraph</span>
            </button>
          </div>

          {draft.story.paragraphs.map((p, idx) => (
            <div
              key={p.id}
              className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#915C27]">Paragraph #{idx + 1}</span>
                <div className="flex items-center gap-1.5">
                  <VisibilityToggle
                    visible={p.visible}
                    onChange={(next) =>
                      onChange({
                        ...draft,
                        story: {
                          ...draft.story,
                          paragraphs: draft.story.paragraphs.map((item) =>
                            item.id === p.id ? { ...item, visible: next } : item,
                          ),
                        },
                      })
                    }
                    ariaLabel={`Toggle visibility for Story paragraph ${idx + 1}`}
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStoryParagraph(idx, -1)}
                    className="rounded border border-[#DDD6CB] p-1 text-[#514A41] disabled:opacity-35"
                    title="Move up"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.story.paragraphs.length - 1}
                    onClick={() => moveStoryParagraph(idx, 1)}
                    className="rounded border border-[#DDD6CB] p-1 text-[#514A41] disabled:opacity-35"
                    title="Move down"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={draft.story.paragraphs.length <= 1}
                    onClick={() =>
                      setDeleteTarget({
                        kind: 'paragraph',
                        id: p.id,
                        label: `Story Paragraph #${idx + 1}`,
                      })
                    }
                    className="rounded border border-[#E5B8B0] bg-[#FCF0ED] p-1 text-[#A33E32] disabled:opacity-35"
                    title="Delete paragraph"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={p.text}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    story: {
                      ...draft.story,
                      paragraphs: draft.story.paragraphs.map((item) =>
                        item.id === p.id ? { ...item, text: e.target.value } : item,
                      ),
                    },
                  })
                }
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] leading-relaxed"
              />
            </div>
          ))}
        </div>

        {/* Optional Story Editorial Image */}
        <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                Our Story Image (Optional)
              </span>
              <p className="text-[11px] text-[#746B60] mt-0.5">
                {draft.story.image
                  ? `Selected: ${draft.story.image.filename}`
                  : 'Optional editorial photograph displayed beneath Our Story heading.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={storyUploadRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handleUploadImage('story', e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setStoryMediaPickerOpen((open) => !open)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#8E8476] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-[#29271F]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#915C27]" />
                <span>Media Library</span>
              </button>
              <button
                type="button"
                disabled={uploadingTarget === 'story'}
                onClick={() => storyUploadRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#915C27] bg-[#FBF6EF] px-2.5 py-1.5 text-xs font-semibold text-[#915C27]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingTarget === 'story' ? 'Uploading...' : 'Upload'}</span>
              </button>
              {draft.story.imageId && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      story: { ...draft.story, imageId: null, image: null },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5B8B0] bg-[#FCF0ED] px-2.5 py-1.5 text-xs font-semibold text-[#A33E32]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          {draft.story.image?.url && (
            <img
              src={draft.story.image.url}
              alt={draft.story.image.alt || 'Our Story Image'}
              className="h-28 w-full max-w-sm rounded-xl object-cover border border-[#DDD6CB]"
            />
          )}

          {storyMediaPickerOpen && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto rounded-lg border border-[#DDD6CB] bg-[#FAF8F4] p-2">
              {mediaLibrary.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChange({
                      ...draft,
                      story: { ...draft.story, imageId: m.id, image: m },
                    });
                    setStoryMediaPickerOpen(false);
                  }}
                  className={`overflow-hidden rounded border text-left ${
                    draft.story.imageId === m.id
                      ? 'border-[#915C27] ring-2 ring-[#915C27]/30'
                      : 'border-[#DDD6CB]'
                  }`}
                >
                  <img src={m.url} alt={m.alt || m.filename} className="h-14 w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Our Approach */}
      <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#915C27]" />
            <h4 className="text-sm font-bold text-[#29271F] font-display">
              3. Our Approach Section
            </h4>
          </div>
          <VisibilityToggle
            visible={draft.approach.visible}
            onChange={(next) =>
              onChange({ ...draft, approach: { ...draft.approach, visible: next } })
            }
            ariaLabel="Toggle Our Approach section visibility"
            size="sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 max-w-sm">
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Section Eyebrow
            </label>
            <input
              type="text"
              value={draft.approach.eyebrow}
              onChange={(e) =>
                onChange({ ...draft, approach: { ...draft.approach, eyebrow: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <button
            type="button"
            onClick={addApproachCard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Approach Card</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {draft.approach.items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold text-[#915C27]">Card #{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <VisibilityToggle
                    visible={item.visible}
                    onChange={(next) =>
                      onChange({
                        ...draft,
                        approach: {
                          ...draft.approach,
                          items: draft.approach.items.map((c) =>
                            c.id === item.id ? { ...c, visible: next } : c,
                          ),
                        },
                      })
                    }
                    ariaLabel={`Toggle visibility for ${item.title || 'Approach card'}`}
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveApproachCard(idx, -1)}
                    className="rounded border border-[#DDD6CB] p-1 text-[#514A41] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.approach.items.length - 1}
                    onClick={() => moveApproachCard(idx, 1)}
                    className="rounded border border-[#DDD6CB] p-1 text-[#514A41] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: 'approach',
                        id: item.id,
                        label: item.title || `Approach Card #${idx + 1}`,
                      })
                    }
                    className="rounded border border-[#E5B8B0] bg-[#FCF0ED] p-1 text-[#A33E32]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={item.title}
                placeholder="Pillar title (e.g. Listen)"
                onChange={(e) =>
                  onChange({
                    ...draft,
                    approach: {
                      ...draft.approach,
                      items: draft.approach.items.map((c) =>
                        c.id === item.id ? { ...c, title: e.target.value } : c,
                      ),
                    },
                  })
                }
                className="w-full rounded-lg border border-[#8E8476] bg-[#FAF8F4] p-2 text-xs font-bold text-[#29271F]"
              />
              <textarea
                rows={3}
                value={item.description}
                placeholder="Description..."
                onChange={(e) =>
                  onChange({
                    ...draft,
                    approach: {
                      ...draft.approach,
                      items: draft.approach.items.map((c) =>
                        c.id === item.id ? { ...c, description: e.target.value } : c,
                      ),
                    },
                  })
                }
                className="w-full rounded-lg border border-[#8E8476] bg-[#FAF8F4] p-2 text-xs text-[#514A41]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Proposed Mission & Proposed Vision */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[#915C27]" />
              <h4 className="text-sm font-bold text-[#29271F] font-display">4a. Mission Card</h4>
            </div>
            <VisibilityToggle
              visible={draft.mission.visible}
              onChange={(next) =>
                onChange({ ...draft, mission: { ...draft.mission, visible: next } })
              }
              ariaLabel="Toggle Mission card visibility"
              size="sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Eyebrow Label
            </label>
            <input
              type="text"
              value={draft.mission.eyebrow}
              onChange={(e) =>
                onChange({ ...draft, mission: { ...draft.mission, eyebrow: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Mission Statement
            </label>
            <textarea
              rows={3}
              value={draft.mission.statement}
              onChange={(e) =>
                onChange({ ...draft, mission: { ...draft.mission, statement: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Footnote (Optional)
            </label>
            <input
              type="text"
              value={draft.mission.footnote}
              onChange={(e) =>
                onChange({ ...draft, mission: { ...draft.mission, footnote: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#746B60]"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#915C27]" />
              <h4 className="text-sm font-bold text-[#29271F] font-display">4b. Vision Card</h4>
            </div>
            <VisibilityToggle
              visible={draft.vision.visible}
              onChange={(next) =>
                onChange({ ...draft, vision: { ...draft.vision, visible: next } })
              }
              ariaLabel="Toggle Vision card visibility"
              size="sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Eyebrow Label
            </label>
            <input
              type="text"
              value={draft.vision.eyebrow}
              onChange={(e) =>
                onChange({ ...draft, vision: { ...draft.vision, eyebrow: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Vision Statement
            </label>
            <textarea
              rows={3}
              value={draft.vision.statement}
              onChange={(e) =>
                onChange({ ...draft, vision: { ...draft.vision, statement: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Footnote (Optional)
            </label>
            <input
              type="text"
              value={draft.vision.footnote}
              onChange={(e) =>
                onChange({ ...draft, vision: { ...draft.vision, footnote: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#746B60]"
            />
          </div>
        </div>
      </section>

      {/* Section 5: Our Services & CTA */}
      <section className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D8] pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#915C27]" />
            <h4 className="text-sm font-bold text-[#29271F] font-display">
              5. Our Services &amp; Call to Action
            </h4>
          </div>
          <VisibilityToggle
            visible={draft.services.visible}
            onChange={(next) =>
              onChange({ ...draft, services: { ...draft.services, visible: next } })
            }
            ariaLabel="Toggle Our Services section visibility"
            size="sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 max-w-sm">
            <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1">
              Services Eyebrow
            </label>
            <input
              type="text"
              value={draft.services.eyebrow}
              onChange={(e) =>
                onChange({ ...draft, services: { ...draft.services, eyebrow: e.target.value } })
              }
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <button
            type="button"
            onClick={addServiceItem}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Service</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {draft.services.items.map((service, idx) => (
            <div
              key={service.id}
              className="flex items-center gap-2 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-2.5"
            >
              <span className="text-[11px] font-bold text-[#915C27] w-6 shrink-0">#{idx + 1}</span>
              <input
                type="text"
                value={service.text}
                placeholder="Service name..."
                onChange={(e) =>
                  onChange({
                    ...draft,
                    services: {
                      ...draft.services,
                      items: draft.services.items.map((item) =>
                        item.id === service.id ? { ...item, text: e.target.value } : item,
                      ),
                    },
                  })
                }
                className="flex-1 rounded-lg border border-[#8E8476] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#29271F]"
              />
              <VisibilityToggle
                visible={service.visible}
                onChange={(next) =>
                  onChange({
                    ...draft,
                    services: {
                      ...draft.services,
                      items: draft.services.items.map((item) =>
                        item.id === service.id ? { ...item, visible: next } : item,
                      ),
                    },
                  })
                }
                ariaLabel={`Toggle visibility for ${service.text || `Service ${idx + 1}`}`}
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveServiceItem(idx, -1)}
                className="rounded border border-[#DDD6CB] p-1 text-[#514A41] disabled:opacity-35"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={idx === draft.services.items.length - 1}
                onClick={() => moveServiceItem(idx, 1)}
                className="rounded border border-[#DDD6CB] p-1 text-[#514A41] disabled:opacity-35"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDeleteTarget({
                    kind: 'service',
                    id: service.id,
                    label: service.text || `Service #${idx + 1}`,
                  })
                }
                className="rounded border border-[#E5B8B0] bg-[#FCF0ED] p-1 text-[#A33E32]"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Bottom CTA Button */}
        <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
              Bottom Call-to-Action Button
            </span>
            <VisibilityToggle
              visible={draft.services.ctaVisible}
              onChange={(next) =>
                onChange({ ...draft, services: { ...draft.services, ctaVisible: next } })
              }
              ariaLabel="Toggle About Us bottom CTA button"
              size="sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#746B60] uppercase mb-1">
                Button Label
              </label>
              <input
                type="text"
                value={draft.services.ctaLabel}
                onChange={(e) =>
                  onChange({ ...draft, services: { ...draft.services, ctaLabel: e.target.value } })
                }
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2 text-xs text-[#29271F]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#746B60] uppercase mb-1">
                Button Link
              </label>
              <input
                type="text"
                value={draft.services.ctaHref}
                onChange={(e) =>
                  onChange({ ...draft, services: { ...draft.services, ctaHref: e.target.value } })
                }
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2 text-xs font-mono text-[#29271F]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Preview Modal */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="About Us Page Preview"
        subtitle="Visual preview matching the public website design system"
        maxWidth="3xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-2.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#514A41]">Viewing:</span>
              <button
                type="button"
                onClick={() => setPreviewMode('draft')}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  previewMode === 'draft'
                    ? 'bg-[#915C27] text-white'
                    : 'border border-[#DDD6CB] bg-white text-[#514A41]'
                }`}
              >
                Current Working Draft
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('published')}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  previewMode === 'published'
                    ? 'bg-[#505C28] text-white'
                    : 'border border-[#DDD6CB] bg-white text-[#514A41]'
                }`}
              >
                Live Published Version
              </button>
            </div>
            <Badge variant={previewMode === 'draft' ? 'warning' : 'olive'} size="sm">
              {previewMode === 'draft' ? 'Draft Preview' : 'Published Live'}
            </Badge>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#DDD6CB] bg-[#f7f3eb] text-[#153b36]">
            {/* Hero */}
            <div className="relative bg-[#123a36] px-6 py-10 text-white">
              {previewData.hero.heroImage?.url && (
                <img
                  src={previewData.hero.heroImage.url}
                  alt={previewData.hero.heroImage.alt || previewData.hero.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              )}
              <div className="relative z-10 max-w-2xl">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#d8c9a7]">
                  {previewData.hero.eyebrow}
                </p>
                <h2 className="font-display mt-3 text-3xl leading-[0.9] tracking-tight">
                  {previewData.hero.title}
                </h2>
                <p className="mt-4 text-xs leading-6 text-white/75">{previewData.hero.copy}</p>
              </div>
            </div>

            {/* Our Story */}
            {previewData.story.visible && (
              <div className="grid gap-6 px-6 py-8 md:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                    {previewData.story.eyebrow}
                  </p>
                  <h3 className="font-display mt-2 text-2xl leading-tight">
                    {previewData.story.heading}
                  </h3>
                  {previewData.story.image?.url && (
                    <img
                      src={previewData.story.image.url}
                      alt={previewData.story.image.alt || previewData.story.heading}
                      className="mt-4 h-32 w-full rounded-xl object-cover"
                    />
                  )}
                </div>
                <div className="space-y-3 text-xs leading-6 text-[#60706c]">
                  {previewData.story.paragraphs
                    .filter((p) => p.visible && p.text.trim())
                    .map((p) => (
                      <p key={p.id}>{p.text}</p>
                    ))}
                </div>
              </div>
            )}

            {/* Our Approach */}
            {previewData.approach.visible && (
              <div className="bg-white px-6 py-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                  {previewData.approach.eyebrow}
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {previewData.approach.items
                    .filter((item) => item.visible && item.title.trim())
                    .map((item) => (
                      <div key={item.id} className="rounded-xl bg-[#edf1eb] p-4">
                        <h4 className="font-display text-xl">{item.title}</h4>
                        <p className="mt-1.5 text-[11px] leading-5 text-[#60706c]">
                          {item.description}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Mission & Vision */}
            {(previewData.mission.visible || previewData.vision.visible) && (
              <div className="grid gap-4 px-6 py-8 md:grid-cols-2">
                {previewData.mission.visible && (
                  <div className="rounded-2xl bg-[#123a36] p-5 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d8c9a7]">
                      {previewData.mission.eyebrow}
                    </p>
                    <p className="font-display mt-3 text-2xl">{previewData.mission.statement}</p>
                    {previewData.mission.footnote && (
                      <p className="mt-3 text-[10px] text-white/55">
                        {previewData.mission.footnote}
                      </p>
                    )}
                  </div>
                )}
                {previewData.vision.visible && (
                  <div className="rounded-2xl bg-[#e7dfcf] p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                      {previewData.vision.eyebrow}
                    </p>
                    <p className="font-display mt-3 text-2xl text-[#153b36]">
                      {previewData.vision.statement}
                    </p>
                    {previewData.vision.footnote && (
                      <p className="mt-3 text-[10px] text-[#6b746f]">
                        {previewData.vision.footnote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Services */}
            {previewData.services.visible && (
              <div className="px-6 pb-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#986c3d]">
                  {previewData.services.eyebrow}
                </p>
                <div className="mt-4 grid gap-2 md:grid-cols-3">
                  {previewData.services.items
                    .filter((s) => s.visible && s.text.trim())
                    .map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-[#173d3820] bg-white/60 p-3 text-xs font-semibold"
                      >
                        {s.text}
                      </div>
                    ))}
                </div>
                {previewData.services.ctaVisible && previewData.services.ctaLabel && (
                  <span className="mt-5 inline-flex items-center rounded-full bg-[#123a36] px-4 py-2 text-xs font-bold text-white">
                    {previewData.services.ctaLabel}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Delete Item Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteItem}
        title="Remove Content Item"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.label}" from the About Us working draft?`
            : ''
        }
        confirmLabel="Remove"
        variant="danger"
      />

      {/* Discard Draft Confirmation */}
      <ConfirmationDialog
        isOpen={discardDialogOpen}
        onClose={() => setDiscardDialogOpen(false)}
        onConfirm={async () => {
          await onDiscardDraft();
          setDiscardDialogOpen(false);
        }}
        title="Discard Unpublished Draft"
        message="Revert all unpublished About Us draft edits back to the currently live published content?"
        confirmLabel="Discard Draft"
        variant="warning"
        isSubmitting={isSaving}
      />
    </div>
  );
};
