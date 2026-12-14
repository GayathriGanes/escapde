import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Image as ImageIcon,
  Loader2,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  ApiError,
  journalsApi,
  travelogramApi,
  type ApiEditorialPost,
  type ApiMedia,
  type EditorialChannel,
  type PublishingStatus,
} from '../../lib/api'
import { isRichTextEmpty, isVideoAssetUrlOrMime } from '../../lib/richText'
import { ConfirmationDialog } from '../destinations/ConfirmationDialog'
import { VisibilityToggle } from '../destinations/VisibilityToggle'
import { MediaPickerModal } from '../ui/MediaPickerModal'
import { RichTextEditor } from '../ui/RichTextEditor'

export interface EditorialFormState {
  id: string | null
  title: string
  subtitle: string
  slug: string
  slugManuallyEdited: boolean
  coverMediaId: string | null
  coverMedia: ApiMedia | null
  externalLink: string
  contentHtml: string
  seoTitle: string
  seoDescription: string
  status: PublishingStatus
  visible: boolean
  createdAt: string | null
  updatedAt: string | null
  publishedAt: string | null
}

export function slugifyEditorialTitle(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 110) || ''
  )
}

function isValidExternalHttpUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function serializeFormSnapshot(state: EditorialFormState): string {
  return JSON.stringify({
    title: state.title.trim(),
    subtitle: state.subtitle.trim(),
    slug: state.slug.trim(),
    coverMediaId: state.coverMediaId || null,
    externalLink: state.externalLink.trim(),
    contentHtml: state.contentHtml,
    seoTitle: state.seoTitle.trim(),
    seoDescription: state.seoDescription.trim(),
    status: state.status,
    visible: state.visible,
  })
}

export function postToFormState(post: ApiEditorialPost): EditorialFormState {
  return {
    id: post.id,
    title: post.title,
    subtitle: post.subtitle ?? '',
    slug: post.slug,
    slugManuallyEdited: true,
    coverMediaId: post.coverMediaId,
    coverMedia: post.coverMedia,
    externalLink: post.externalLink || '',
    contentHtml: post.contentHtml || '',
    seoTitle: post.seoTitle || '',
    seoDescription: post.seoDescription || '',
    status: post.status,
    visible: post.visible,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    publishedAt: post.publishedAt,
  }
}

interface EditorialWorkspaceProps {
  channel: EditorialChannel
  initialState: EditorialFormState
  canPublish?: boolean
  onClose: (didChange: boolean) => void
  onOpenPreview: (current: EditorialFormState) => void
  onSavedNotice: (message: string) => void
}

export const EditorialWorkspace: React.FC<EditorialWorkspaceProps> = ({
  channel,
  initialState,
  canPublish = true,
  onClose,
  onOpenPreview,
  onSavedNotice,
}) => {
  const isJournal = channel === 'journal'
  const api = isJournal ? journalsApi : travelogramApi
  const moduleName = isJournal ? 'Escapde Journals' : 'Travelogram'
  const singularName = isJournal ? 'Journal Article' : 'Travelogram Story'
  const publicBasePath = isJournal ? '/journals' : '/travelogram'

  const [form, setForm] = useState<EditorialFormState>(initialState)
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    serializeFormSnapshot(initialState),
  )
  const [didPersistAnything, setDidPersistAnything] = useState(false)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [coverPickerOpen, setCoverPickerOpen] = useState(false)
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false)

  const [savingMode, setSavingMode] = useState<'idle' | 'autosaving' | 'saving' | 'publishing'>(
    'idle',
  )
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(initialState.updatedAt)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const titleInputRef = useRef<HTMLTextAreaElement>(null)
  const subtitleInputRef = useRef<HTMLTextAreaElement>(null)
  const formRef = useRef(form)
  formRef.current = form

  const currentSnapshot = useMemo(() => serializeFormSnapshot(form), [form])
  const hasUnsavedChanges = currentSnapshot !== savedSnapshot
  const isBusy = savingMode !== 'idle'

  // Keep textareas synced on resize/font changes without blocking wrapped placeholders
  useEffect(() => {
    const syncHeights = () => {
      for (const el of [titleInputRef.current, subtitleInputRef.current]) {
        if (!el) continue
        el.style.height = 'auto'
        el.style.height = `${el.scrollHeight}px`
      }
    }
    syncHeights()
    window.addEventListener('resize', syncHeights)
    return () => window.removeEventListener('resize', syncHeights)
  }, [form.title, form.subtitle])

  // Browser navigation / tab close guard when unsaved edits exist
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Local recovery buffer when editing a published post (prevents live overwrite before Update)
  useEffect(() => {
    if (form.status === 'PUBLISHED' && form.id && hasUnsavedChanges) {
      try {
        localStorage.setItem(
          `escapde_editorial_recovery_${channel}_${form.id}`,
          JSON.stringify({ savedAt: Date.now(), form }),
        )
      } catch {
        // Ignore storage quota errors cleanly
      }
    }
  }, [channel, form, hasUnsavedChanges])

  const persistToBackend = useCallback(
    async (
      targetStatus: PublishingStatus,
      options: { isAutosave?: boolean } = {},
    ): Promise<ApiEditorialPost | null> => {
      const snapshotState = formRef.current
      const cleanTitle = snapshotState.title.trim()

      if (cleanTitle.length < 2) {
        if (!options.isAutosave) {
          setErrorMsg('Please enter a headline of at least 2 characters.')
        }
        return null
      }

      const resolvedSlug = slugifyEditorialTitle(snapshotState.slug || cleanTitle)
      if (!resolvedSlug) {
        if (!options.isAutosave) {
          setErrorMsg('Please provide a valid URL slug in Article Settings.')
        }
        return null
      }

      if (snapshotState.externalLink.trim() && !isValidExternalHttpUrl(snapshotState.externalLink)) {
        if (!options.isAutosave) {
          setErrorMsg('Optional external link must start with http:// or https://.')
          setSettingsOpen(true)
        }
        return null
      }

      if (targetStatus === 'PUBLISHED' && isRichTextEmpty(snapshotState.contentHtml)) {
        setErrorMsg('Please write article content or add an image/video before publishing.')
        return null
      }

      setErrorMsg(null)
      setSavingMode(
        options.isAutosave
          ? 'autosaving'
          : targetStatus === 'PUBLISHED'
            ? 'publishing'
            : 'saving',
      )

      try {
        const payload = {
          title: cleanTitle,
          slug: resolvedSlug,
          coverMediaId: snapshotState.coverMediaId,
          externalLink: snapshotState.externalLink.trim() || null,
          excerpt: snapshotState.subtitle.trim() || null,
          contentHtml: snapshotState.contentHtml,
          seoTitle: snapshotState.seoTitle.trim() || null,
          seoDescription: snapshotState.seoDescription.trim() || null,
          status: targetStatus,
          visible: snapshotState.visible,
        }

        const res = snapshotState.id
          ? await api.update(snapshotState.id, payload)
          : await api.create(payload)

        const updatedState = postToFormState(res.post)
        setForm(updatedState)
        setSavedSnapshot(serializeFormSnapshot(updatedState))
        setLastSavedAt(res.post.updatedAt)
        setDidPersistAnything(true)

        if (res.post.id) {
          try {
            localStorage.removeItem(`escapde_editorial_recovery_${channel}_${res.post.id}`)
          } catch {
            // Ignore
          }
        }

        if (!options.isAutosave) {
          onSavedNotice(
            targetStatus === 'PUBLISHED'
              ? `${singularName} "${res.post.title}" ${
                  snapshotState.status === 'PUBLISHED' ? 'updated cleanly.' : 'published live.'
                }`
              : `${singularName} "${res.post.title}" saved as draft.`,
          )
        }

        return res.post
      } catch (err) {
        if (!options.isAutosave) {
          setErrorMsg(err instanceof ApiError ? err.message : `Failed to save ${singularName}.`)
        } else {
          setErrorMsg(
            err instanceof ApiError
              ? `Autosave paused: ${err.message}`
              : 'Autosave paused due to a network error.',
          )
        }
        return null
      } finally {
        setSavingMode('idle')
      }
    },
    [api, channel, onSavedNotice, singularName],
  )

  // Automatic draft saving (debounced 2.5s) for new or Draft entries
  useEffect(() => {
    if (!hasUnsavedChanges || isBusy) return
    if (form.status === 'PUBLISHED') return
    if (form.title.trim().length < 2) return
    if (form.externalLink.trim() && !isValidExternalHttpUrl(form.externalLink)) return

    const timer = window.setTimeout(() => {
      persistToBackend('DRAFT', { isAutosave: true })
    }, 2500)

    return () => window.clearTimeout(timer)
  }, [
    form.title,
    form.subtitle,
    form.slug,
    form.coverMediaId,
    form.externalLink,
    form.contentHtml,
    form.seoTitle,
    form.seoDescription,
    form.visible,
    form.status,
    hasUnsavedChanges,
    isBusy,
    persistToBackend,
  ])

  const handleRequestClose = () => {
    if (hasUnsavedChanges) {
      setLeaveConfirmOpen(true)
      return
    }
    onClose(didPersistAnything)
  }

  const handleTitleChange = (nextTitle: string) => {
    setForm((prev) => ({
      ...prev,
      title: nextTitle.replace(/\r?\n/g, ' '),
      slug: prev.slugManuallyEdited ? prev.slug : slugifyEditorialTitle(nextTitle),
    }))
    setErrorMsg(null)
  }

  const coverIsVideo = form.coverMedia
    ? isVideoAssetUrlOrMime(form.coverMedia.url, form.coverMedia.mimeType)
    : false

  const formattedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null

  const titlePlaceholder = isJournal
    ? 'Give your journal article a headline...'
    : 'Give your Travelogram story a title...'
  const subtitlePlaceholder =
    'Add an optional subtitle or introduction to set the scene...'

  const studioContent = (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-[#F5F1E8] text-[#29271F] overflow-hidden"
      role="region"
      aria-label={`${singularName} Full-Screen Writing Studio`}
    >
      {/* Top Studio Header Bar */}
      <header className="shrink-0 border-b border-[#DDD6CB] bg-[#FFFDFC] px-3 sm:px-6 py-2.5 min-h-16 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 basis-auto">
          <button
            type="button"
            onClick={handleRequestClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Back to {moduleName}</span>
            <span className="md:hidden">Back</span>
          </button>

          <div className="h-5 w-px bg-[#E5DEC9] hidden sm:block shrink-0" />

          {/* Status & Autosave Readout */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 text-xs">
            <span
              className={`inline-flex items-center shrink-0 rounded-full px-2 sm:px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                form.status === 'PUBLISHED'
                  ? 'bg-[#EAF0D8] text-[#3C451F] border border-[#D4DFB1]'
                  : 'bg-[#FAF3E4] text-[#82520F] border border-[#E8CDA9]'
              }`}
            >
              {form.status === 'PUBLISHED' ? 'Published' : 'Draft'}
            </span>

            {savingMode === 'autosaving' || savingMode === 'saving' || savingMode === 'publishing' ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#915C27] min-w-0">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                <span className="truncate">
                  {savingMode === 'autosaving'
                    ? 'Auto-saving...'
                    : savingMode === 'publishing'
                      ? 'Publishing...'
                      : 'Saving...'}
                </span>
              </span>
            ) : hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#82520F] min-w-0">
                <Clock className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline truncate">
                  {form.status === 'PUBLISHED'
                    ? 'Unsaved edits — click Update to publish'
                    : 'Unsaved changes'}
                </span>
                <span className="sm:hidden truncate">Unsaved</span>
              </span>
            ) : lastSavedAt ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#505C28] min-w-0">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {form.status === 'PUBLISHED'
                    ? `Saved${formattedTime ? ` • ${formattedTime}` : ''}`
                    : `Saved${formattedTime ? ` ${formattedTime}` : ''}`}
                </span>
              </span>
            ) : (
              <span className="text-[11px] text-[#746B60] hidden xl:inline truncate">
                Start typing a headline to enable auto-save
              </span>
            )}
          </div>
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 max-w-full">
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-expanded={settingsOpen}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors ${
              settingsOpen
                ? 'border-[#915C27] bg-[#FBF6EF] text-[#915C27]'
                : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#29271F] hover:bg-[#F2EEE7]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden lg:inline">Article Settings</span>
            <span className="lg:hidden">Settings</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPreview(form)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors"
          >
            <Eye className="h-3.5 w-3.5 text-[#915C27] shrink-0" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          {form.status !== 'PUBLISHED' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => persistToBackend('DRAFT')}
              className="rounded-xl border border-[#8E8476] bg-[#FAF8F4] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] disabled:opacity-50 transition-colors"
            >
              <span className="hidden sm:inline">Save Draft</span>
              <span className="sm:hidden">Save</span>
            </button>
          )}

          {canPublish && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => persistToBackend('PUBLISHED')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3 sm:px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#74481E] disabled:opacity-50 transition-colors shadow-xs"
            >
              <Send className="h-3.5 w-3.5 shrink-0" />
              <span>{form.status === 'PUBLISHED' ? 'Update' : 'Publish'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Error Banner */}
      {errorMsg && (
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[#F4E7D5] bg-[#FCF0ED] px-6 py-2.5 text-xs font-medium text-[#A33E32]">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="rounded p-0.5 hover:bg-[#F9DFD9]"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace Area: Spacious Canvas + Responsive Collapsible Settings Panel */}
      <div className="relative flex-1 flex min-w-0 min-h-0 overflow-hidden">
        {/* Scrollable Central Writing Canvas */}
        <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-2.5 py-4 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-4xl min-w-0 rounded-2xl sm:rounded-3xl border border-[#E5DEC9] bg-[#FFFDFC] px-4 py-5 sm:px-8 sm:py-9 lg:px-12 lg:py-11 xl:px-14 xl:py-12 shadow-sm">
            {/* Compact Top Metadata Strip & Cover Quick-Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 sm:pb-5 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#915C27]">
                {isJournal ? 'Escapde Journal Article' : 'Travelogram Story'}
              </span>

              <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                {form.coverMedia?.url ? (
                  <button
                    type="button"
                    onClick={() => setCoverPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D4DFB1] bg-[#F6F8EF] px-3 py-1 text-[11px] font-semibold text-[#505C28] hover:bg-[#EAF0D8] transition-colors max-w-full min-w-0"
                  >
                    {coverIsVideo ? (
                      <Film className="h-3 w-3 shrink-0" />
                    ) : (
                      <ImageIcon className="h-3 w-3 shrink-0" />
                    )}
                    <span className="max-w-[150px] sm:max-w-[200px] truncate">
                      Cover: {form.coverMedia.filename}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCoverPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#C7BFAF] bg-[#FAF8F4] px-3 py-1 text-[11px] font-semibold text-[#514A41] hover:border-[#915C27] hover:text-[#915C27] transition-colors"
                  >
                    <ImageIcon className="h-3 w-3 shrink-0" />
                    <span>Add Cover Image / Video</span>
                  </button>
                )}
              </div>
            </div>

            {/* Cover Thumbnail Preview Strip (compact, non-blocking, editable via Settings) */}
            {form.coverMedia?.url && (
              <div className="mb-7 overflow-hidden rounded-2xl border border-[#E5DEC9] bg-[#FAF8F4]">
                {coverIsVideo ? (
                  <video
                    src={form.coverMedia.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-[340px] w-full bg-[#12150c] object-cover"
                  />
                ) : (
                  <img
                    src={form.coverMedia.url}
                    alt={form.coverMedia.alt || form.title || 'Cover preview'}
                    className="max-h-[340px] w-full object-cover"
                  />
                )}
              </div>
            )}

            {/* Headline & Optional Subtitle (CSS grid overlay prevents multi-line placeholder clipping) */}
            <div className="border-b border-[#E8E2D8] pb-5 sm:pb-6 mb-5 sm:mb-6 space-y-2.5 sm:space-y-3 min-w-0">
              <div className="grid min-w-0">
                <span
                  aria-hidden="true"
                  className="col-start-1 row-start-1 invisible pointer-events-none whitespace-pre-wrap break-words font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-[1.15] tracking-tight"
                >
                  {(form.title || titlePlaceholder) + ' '}
                </span>
                <textarea
                  ref={titleInputRef}
                  rows={1}
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  aria-label="Article title"
                  placeholder={titlePlaceholder}
                  className="col-start-1 row-start-1 w-full min-w-0 break-words resize-none overflow-hidden bg-transparent font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-[1.15] tracking-tight text-[#153b36] placeholder:text-[#B8B0A4] focus:outline-none"
                />
              </div>

              <div className="grid min-w-0">
                <span
                  aria-hidden="true"
                  className="col-start-1 row-start-1 invisible pointer-events-none whitespace-pre-wrap break-words text-base sm:text-lg lg:text-xl leading-relaxed"
                >
                  {(form.subtitle || subtitlePlaceholder) + ' '}
                </span>
                <textarea
                  ref={subtitleInputRef}
                  rows={1}
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      subtitle: e.target.value,
                    }))
                  }
                  aria-label="Article subtitle or introduction"
                  placeholder={subtitlePlaceholder}
                  className="col-start-1 row-start-1 w-full min-w-0 break-words resize-none overflow-hidden bg-transparent text-base sm:text-lg lg:text-xl leading-relaxed text-[#5e6d69] placeholder:text-[#B8B0A4] focus:outline-none"
                />
              </div>
            </div>

            {/* Word / LinkedIn Style Article Body Editor */}
            <RichTextEditor
              variant="document"
              value={form.contentHtml}
              onChange={(html) => setForm((prev) => ({ ...prev, contentHtml: html }))}
              enableMediaTools
              placeholder={
                isJournal
                  ? 'Start writing your story... Use the sticky toolbar above for headings, quotes, hyperlinks, and inline images or videos between paragraphs.'
                  : 'Tell the visual story... Weave inline photography, videos, quotes, and formatted commentary seamlessly between paragraphs.'
              }
              ariaLabel={`${singularName} article content`}
            />
          </div>
        </div>

        {/* Mobile/Tablet Backdrop for Collapsible Article Settings Drawer */}
        {settingsOpen && (
          <div
            onClick={() => setSettingsOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-[#29271F]/40 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* Separate Collapsible Article Settings Panel (Drawer below 1024px, Docked Side Panel at >= 1024px) */}
        {settingsOpen && (
          <aside
            aria-label="Article Settings"
            className="fixed inset-y-0 right-0 z-50 w-full max-w-[92vw] sm:max-w-[390px] lg:static lg:z-auto lg:w-[340px] xl:w-[380px] shrink-0 border-l border-[#DDD6CB] bg-[#FAF8F4] overflow-y-auto overflow-x-hidden p-4 sm:p-5 space-y-5 shadow-2xl lg:shadow-inner"
          >
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#29271F] font-display">Article Settings</h3>
                <p className="text-[11px] text-[#746B60]">
                  Publishing, cover media, URL slug, links &amp; SEO
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1.5 text-[#746B60] hover:bg-[#F2EEE7] hover:text-[#29271F]"
                aria-label="Close settings panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 1. Publication & Website Visibility */}
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#746B60]">
                  Publication Status
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    form.status === 'PUBLISHED'
                      ? 'bg-[#EAF0D8] text-[#3C451F]'
                      : 'bg-[#FAF3E4] text-[#82520F]'
                  }`}
                >
                  {form.status}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-3">
                <div>
                  <p className="font-semibold text-[#29271F]">Website Visibility</p>
                  <p className="text-[10px] text-[#746B60]">
                    {form.visible
                      ? 'Visible publicly once published'
                      : 'Hidden from public website'}
                  </p>
                </div>
                <VisibilityToggle
                  visible={form.visible}
                  onChange={(next) => setForm((prev) => ({ ...prev, visible: next }))}
                />
              </div>

              {form.status === 'PUBLISHED' && (
                <div className="border-t border-[#E8E2D8] pt-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => persistToBackend('DRAFT')}
                    className="w-full rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-2 text-xs font-semibold text-[#82520F] hover:bg-[#F4E7D5] disabled:opacity-50"
                  >
                    Unpublish &amp; Revert to Draft
                  </button>
                </div>
              )}
            </div>

            {/* 2. Cover Media (Image or Video) */}
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#746B60]">
                  Cover Media
                </span>
                {form.coverMedia && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, coverMediaId: null, coverMedia: null }))
                    }
                    className="text-[11px] font-semibold text-[#A33E32] hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              {form.coverMedia?.url ? (
                <div className="space-y-2">
                  <div className="overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#F2EEE7]">
                    {coverIsVideo ? (
                      <video
                        src={form.coverMedia.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="aspect-video w-full bg-[#12150c] object-cover"
                      />
                    ) : (
                      <img
                        src={form.coverMedia.url}
                        alt={form.coverMedia.alt || form.title}
                        className="aspect-video w-full object-cover"
                      />
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-[#514A41] truncate">
                    {form.coverMedia.filename}
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] py-4 text-center text-[11px] text-[#8E8476]">
                  No cover image or video chosen
                </p>
              )}

              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#915C27] px-3 py-2 text-xs font-semibold text-white hover:bg-[#74481E]"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{form.coverMedia ? 'Change Cover Media' : 'Select / Upload Cover'}</span>
              </button>
            </div>

            {/* 3. URL Slug & External Link */}
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#746B60]">
                  URL Slug *
                </span>
                <div className="flex items-center rounded-xl border border-[#8E8476] bg-[#FFFDFC] overflow-hidden min-w-0">
                  <span className="bg-[#FAF8F4] border-r border-[#DDD6CB] px-2 py-2 text-[10px] font-mono text-[#746B60] shrink-0 max-w-[115px] truncate">
                    {publicBasePath}/
                  </span>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                        slugManuallyEdited: true,
                      }))
                    }
                    placeholder="auto-generated-slug"
                    className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-xs font-mono text-[#29271F] focus:outline-none"
                  />
                </div>
              </label>

              <label className="block space-y-1 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#746B60]">
                  Optional External Link
                </span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="url"
                    value={form.externalLink}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, externalLink: e.target.value }))
                    }
                    placeholder="https://..."
                    className="min-w-0 flex-1 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs text-[#29271F]"
                  />
                  {form.externalLink && isValidExternalHttpUrl(form.externalLink) && (
                    <a
                      href={form.externalLink}
                      target="_blank"
                      rel="noreferrer"
                      title="Open link"
                      className="shrink-0 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-2 text-[#915C27] hover:bg-[#F2EEE7]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </label>
            </div>

            {/* 4. SEO Metadata */}
            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 space-y-3 text-xs">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#746B60]">
                SEO &amp; Social Sharing
              </span>
              <label className="block space-y-1">
                <span className="text-[10px] font-semibold text-[#746B60]">SEO Title</span>
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                  placeholder={form.title || 'Defaults to headline'}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] font-semibold text-[#746B60]">Meta Description</span>
                <textarea
                  rows={3}
                  value={form.seoDescription}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, seoDescription: e.target.value }))
                  }
                  placeholder={
                    form.subtitle || 'Defaults to subtitle or automatic content excerpt'
                  }
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs resize-y"
                />
              </label>
            </div>

            {/* 5. Timestamps */}
            {form.id && (
              <div className="rounded-2xl border border-[#E5DEC9] bg-[#FFFDFC] p-4 space-y-2 text-[11px] text-[#746B60]">
                <div className="flex justify-between gap-2">
                  <span>Created</span>
                  <span className="font-medium text-[#29271F]">
                    {form.createdAt ? new Date(form.createdAt).toLocaleString() : '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Last Updated</span>
                  <span className="font-medium text-[#29271F]">
                    {form.updatedAt ? new Date(form.updatedAt).toLocaleString() : '—'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Published</span>
                  <span className="font-medium text-[#29271F]">
                    {form.publishedAt ? new Date(form.publishedAt).toLocaleString() : 'Draft only'}
                  </span>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Cover Media Picker Modal */}
      <MediaPickerModal
        isOpen={coverPickerOpen}
        onClose={() => setCoverPickerOpen(false)}
        mediaKind="all"
        selectedMediaId={form.coverMediaId}
        title={`Select Cover Media (${moduleName})`}
        subtitle="Pick an existing image or video from Media Library, or upload a new file to ImageKit."
        onSelect={(media) =>
          setForm((prev) => ({
            ...prev,
            coverMediaId: media.id,
            coverMedia: media,
          }))
        }
      />

      {/* Unsaved Changes Leave Confirmation */}
      <ConfirmationDialog
        isOpen={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        onConfirm={() => {
          setLeaveConfirmOpen(false)
          onClose(didPersistAnything)
        }}
        title="Unsaved Changes"
        message={`You have unsaved edits on "${
          form.title.trim() || `Untitled ${singularName}`
        }". Leave the writing studio without saving?`}
        confirmLabel="Leave Without Saving"
        cancelLabel="Continue Writing"
        variant="warning"
      />
    </div>
  )

  return typeof document !== 'undefined'
    ? createPortal(studioContent, document.body)
    : studioContent
}
