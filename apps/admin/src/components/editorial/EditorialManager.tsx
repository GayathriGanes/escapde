import React, { useCallback, useEffect, useState } from 'react'
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clapperboard,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Globe,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  ApiError,
  journalsApi,
  travelogramApi,
  type ApiEditorialPost,
  type EditorialChannel,
  type PublishingStatus,
  type RbacModule,
} from '../../lib/api'
import {
  isRichTextEmpty,
  isVideoAssetUrlOrMime,
  stripHtmlToPlainText,
} from '../../lib/richText'
import { ConfirmationDialog } from '../destinations/ConfirmationDialog'
import { VisibilityToggle } from '../destinations/VisibilityToggle'
import { CopyUrlButton } from '../ui/CopyUrlButton'
import { Modal } from '../ui/Modal'
import { RichTextContent } from '../ui/RichTextContent'
import { getPublicEditorialUrl } from '../../lib/publicWebsiteUrl'
import {
  EditorialWorkspace,
  postToFormState,
  slugifyEditorialTitle,
  type EditorialFormState,
} from './EditorialWorkspace'

const EMPTY_WORKSPACE_STATE: EditorialFormState = {
  id: null,
  title: '',
  subtitle: '',
  slug: '',
  slugManuallyEdited: false,
  coverMediaId: null,
  coverMedia: null,
  externalLink: '',
  contentHtml: '',
  seoTitle: '',
  seoDescription: '',
  status: 'DRAFT',
  visible: true,
  createdAt: null,
  updatedAt: null,
  publishedAt: null,
}

export const EditorialManager: React.FC<{ channel: EditorialChannel }> = ({ channel }) => {
  const { hasPermission } = useAuth()
  const isJournal = channel === 'journal'
  const moduleKey: RbacModule = isJournal ? 'journals' : 'travelogram'
  const canCreate = hasPermission(moduleKey, 'create')
  const canEdit = hasPermission(moduleKey, 'edit')
  const canDelete = hasPermission(moduleKey, 'delete')
  const canPublish = hasPermission(moduleKey, 'publish')
  const api = isJournal ? journalsApi : travelogramApi
  const moduleName = isJournal ? 'Escapde Journals' : 'Travelogram'
  const singularName = isJournal ? 'Journal Article' : 'Travelogram Story'
  const publicBasePath = isJournal ? '/journals' : '/travelogram'

  const [posts, setPosts] = useState<ApiEditorialPost[]>([])
  const [counts, setCounts] = useState({ total: 0, published: 0, draft: 0, hidden: 0 })
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL')
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all')

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [workspaceInitialState, setWorkspaceInitialState] = useState<EditorialFormState | null>(null)

  const [previewTarget, setPreviewTarget] = useState<EditorialFormState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ApiEditorialPost | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadPosts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.list({
        search: searchTerm,
        status: statusFilter,
        visibility: visibilityFilter,
      })
      setPosts(res.posts)
      setCounts(res.counts)
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        setFeedback({
          type: 'error',
          text: err instanceof ApiError ? err.message : `Failed to load ${moduleName}.`,
        })
      }
    } finally {
      setLoading(false)
    }
  }, [api, moduleName, searchTerm, statusFilter, visibilityFilter])

  useEffect(() => {
    loadPosts()
  }, [loadPosts])

  const openCreateWorkspace = () => {
    setWorkspaceInitialState({ ...EMPTY_WORKSPACE_STATE })
  }

  const openEditWorkspace = (post: ApiEditorialPost) => {
    setWorkspaceInitialState(postToFormState(post))
  }

  const handleQuickVisibility = async (post: ApiEditorialPost, nextVisible: boolean) => {
    try {
      await api.update(post.id, { visible: nextVisible })
      setFeedback({
        type: 'success',
        text: nextVisible
          ? `"${post.title}" is now visible on the public website (when published).`
          : `"${post.title}" is hidden from the public website.`,
      })
      await loadPosts()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update visibility.',
      })
    }
  }

  const handleQuickPublishToggle = async (post: ApiEditorialPost) => {
    const nextStatus: PublishingStatus = post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
    try {
      await api.update(post.id, { status: nextStatus })
      setFeedback({
        type: 'success',
        text:
          nextStatus === 'PUBLISHED'
            ? `"${post.title}" published cleanly.`
            : `"${post.title}" moved back to Draft and removed from the public site.`,
      })
      await loadPosts()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update publish status.',
      })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.remove(deleteTarget.id)
      setFeedback({
        type: 'success',
        text: `Deleted ${singularName.toLowerCase()} "${deleteTarget.title}".`,
      })
      setDeleteTarget(null)
      await loadPosts()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Delete failed.',
      })
    } finally {
      setDeleting(false)
    }
  }

  const publicListUrl = getPublicEditorialUrl(channel)
  const previewIsVideo = previewTarget?.coverMedia
    ? isVideoAssetUrlOrMime(previewTarget.coverMedia.url, previewTarget.coverMedia.mimeType)
    : false

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display flex items-center gap-2">
              {isJournal ? (
                <BookOpen className="h-5 w-5 text-[#915C27]" />
              ) : (
                <Clapperboard className="h-5 w-5 text-[#915C27]" />
              )}
              <span>{moduleName}</span>
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              {counts.published} Published
            </span>
            <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-xs font-semibold text-[#82520F] border border-[#E8CDA9]">
              {counts.draft} Drafts
            </span>
            {counts.hidden > 0 && (
              <span className="rounded bg-[#F2EEE7] px-2 py-0.5 text-xs font-semibold text-[#746B60] border border-[#DDD6CB]">
                {counts.hidden} Hidden
              </span>
            )}
          </div>
          <p className="text-xs text-[#746B60] mt-1">
            {isJournal
              ? 'Editorial travel articles, destination guides, and long-form magazine stories published to /journals.'
              : 'Visual, image- and video-led travel moments published independently to /travelogram.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {publicListUrl ? (
            <a
              href={publicListUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3.5 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-[#915C27]" />
              <span>Open {publicBasePath}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-2 text-[11px] font-medium text-[#82520F]">
              Configure VITE_PUBLIC_WEBSITE_URL for live link
            </span>
          )}

          {canCreate && (
            <button
              type="button"
              onClick={openCreateWorkspace}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>New {singularName}</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#3C451F]'
              : 'border-[#F4E7D5] bg-[#FCF0ED] text-[#A33E32]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-0.5 opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746B60]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${moduleName.toLowerCase()} by title, slug, or summary...`}
            className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2.5 pl-9 pr-4 text-xs text-[#29271F] placeholder:text-[#746B60]"
          />
        </div>

        <select
          aria-label="Filter by publishing status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'PUBLISHED' | 'DRAFT')}
          className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#29271F]"
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published Only</option>
          <option value="DRAFT">Drafts Only</option>
        </select>

        <select
          aria-label="Filter by website visibility"
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'visible' | 'hidden')}
          className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#29271F]"
        >
          <option value="all">All Visibility</option>
          <option value="visible">Shown on Website</option>
          <option value="hidden">Hidden on Website</option>
        </select>
      </div>

      {/* Entries List */}
      {loading ? (
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-12 text-center text-xs text-[#746B60]">
          Loading {moduleName}...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF6EF] border border-[#E8CDA9] text-[#915C27]">
            {isJournal ? <BookOpen className="h-6 w-6" /> : <Clapperboard className="h-6 w-6" />}
          </div>
          <h3 className="text-base font-bold font-display text-[#29271F]">
            No {moduleName} entries yet
          </h3>
          <p className="mx-auto max-w-md text-xs text-[#746B60]">
            Launch the distraction-free article studio to write formatted stories with Media Library
            imagery and embedded videos.
          </p>
          <button
            type="button"
            onClick={openCreateWorkspace}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#74481E]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create {singularName}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {posts.map((post) => {
            const coverVideo = post.coverMedia
              ? isVideoAssetUrlOrMime(post.coverMedia.url, post.coverMedia.mimeType)
              : false
            const previewSnippet =
              post.subtitle || post.excerpt || stripHtmlToPlainText(post.contentHtml)
            return (
              <article
                key={post.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] shadow-xs transition-all hover:border-[#8E8476] hover:shadow-md"
              >
                <div>
                  {/* Cover Media */}
                  <div className="relative aspect-video w-full bg-[#F2EEE7] border-b border-[#E8E2D8] overflow-hidden">
                    {post.coverMedia?.url ? (
                      coverVideo ? (
                        <video
                          src={post.coverMedia.url}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={post.coverMedia.url}
                          alt={post.coverMedia.alt || post.title}
                          className="h-full w-full object-cover"
                        />
                      )
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-[#8E8476] gap-1">
                        <ImageIcon className="h-6 w-6 opacity-50" />
                        <span className="text-[11px]">No cover media</span>
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-xs ${
                          post.status === 'PUBLISHED'
                            ? 'bg-[#505C28] text-white'
                            : 'bg-[#82520F] text-white'
                        }`}
                      >
                        {post.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                      </span>
                      {coverVideo && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#29271F]/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Film className="h-2.5 w-2.5" />
                          Video
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#29271F] font-display leading-snug line-clamp-2">
                        {post.title}
                      </h3>
                    </div>

                    <p className="text-[11px] font-mono text-[#746B60] truncate">
                      {publicBasePath}/{post.slug}
                    </p>

                    {previewSnippet && (
                      <p className="text-xs text-[#514A41] line-clamp-2 leading-relaxed">
                        {previewSnippet}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#746B60]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {post.publishedAt
                          ? `Published ${new Date(post.publishedAt).toLocaleDateString()}`
                          : `Updated ${new Date(post.updatedAt).toLocaleDateString()}`}
                      </span>
                      {canEdit ? (
                        <VisibilityToggle
                          visible={post.visible}
                          onChange={(next) => handleQuickVisibility(post, next)}
                          ariaLabel={`Toggle website visibility for ${post.title}`}
                        />
                      ) : (
                        <span className="text-[11px] font-medium text-[#746B60]">
                          {post.visible ? 'Visible' : 'Hidden'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#E8E2D8] bg-[#FAF8F4] px-3 py-2.5 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEditWorkspace(post)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 font-semibold text-[#29271F] hover:border-[#915C27] hover:text-[#915C27]"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Write / Edit</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewTarget(postToFormState(post))}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Preview</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => handleQuickPublishToggle(post)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition-colors ${
                          post.status === 'PUBLISHED'
                            ? 'border-[#E8CDA9] bg-[#FAF3E4] text-[#82520F] hover:bg-[#F4E7D5]'
                            : 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28] hover:bg-[#EAF0D8]'
                        }`}
                      >
                        {post.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        aria-label={`Delete ${post.title}`}
                        className="inline-flex items-center justify-center rounded-lg border border-[#D8B4AD] bg-[#FCF0ED] p-1.5 text-[#A33E32] hover:bg-[#F9DFD9]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Full-Screen Word / LinkedIn Article Writing Studio */}
      {workspaceInitialState && (
        <EditorialWorkspace
          channel={channel}
          initialState={workspaceInitialState}
          canPublish={canPublish}
          onClose={async (didChange) => {
            setWorkspaceInitialState(null)
            if (didChange) {
              await loadPosts()
            }
          }}
          onOpenPreview={(current) => setPreviewTarget(current)}
          onSavedNotice={(message) => setFeedback({ type: 'success', text: message })}
        />
      )}

      {/* Preview Modal */}
      {previewTarget && (() => {
        const previewSlug = previewTarget.slug || slugifyEditorialTitle(previewTarget.title)
        const isLivePublic = previewTarget.status === 'PUBLISHED' && previewTarget.visible
        const previewLiveUrl = isLivePublic ? getPublicEditorialUrl(channel, previewSlug) : null

        return (
          <Modal
            isOpen={!!previewTarget}
            onClose={() => setPreviewTarget(null)}
            title={`${singularName} Preview`}
            subtitle={`${publicBasePath}/${previewSlug || 'preview'} • ${
              isLivePublic
                ? 'Live on Website'
                : !previewTarget.visible
                  ? 'Hidden on Website'
                  : 'Draft Only (Not Public)'
            }`}
            maxWidth="3xl"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-4 py-2.5 text-xs">
                <span className="font-mono text-[#746B60] truncate">
                  {publicBasePath}/{previewSlug || 'preview'}
                </span>
                {isLivePublic ? (
                  previewLiveUrl ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <CopyUrlButton url={previewLiveUrl} />
                      <a
                        href={previewLiveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{isJournal ? 'Open Live Article' : 'Open Live Story'}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ) : (
                    <span className="inline-flex items-center rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-1 text-[11px] font-medium text-[#82520F]">
                      Live link unavailable — configure VITE_PUBLIC_WEBSITE_URL
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CDA9] bg-[#FAF3E4] px-3 py-1 text-[11px] font-medium text-[#82520F]">
                    <EyeOff className="h-3.5 w-3.5" />
                    Not live publicly while {!previewTarget.visible ? 'Hidden' : 'Draft'}
                  </span>
                )}
              </div>

              <div
                className={`rounded-2xl overflow-hidden border border-[#DDD6CB] ${
                  isJournal ? 'bg-[#F8F5EE] text-[#153b36]' : 'bg-[#123a36] text-white'
                }`}
              >
            {previewTarget.coverMedia?.url && (
              <div className="relative aspect-[16/8] w-full bg-black/20">
                {previewIsVideo ? (
                  <video
                    src={previewTarget.coverMedia.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={previewTarget.coverMedia.url}
                    alt={previewTarget.coverMedia.alt || previewTarget.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            )}
            <div className="p-6 md:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                    isJournal ? 'text-[#8b643b]' : 'text-[#d8c9a7]'
                  }`}
                >
                  {isJournal ? 'Escapde Journal' : 'Travelogram Story'}
                </span>
                {previewTarget.visible ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#647332] bg-white/90 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3" /> Visible
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#82520F] bg-[#FAF3E4] px-2 py-0.5 rounded-full">
                    <EyeOff className="h-3 w-3" /> Hidden
                  </span>
                )}
              </div>

              <h3 className="font-display text-3xl md:text-4xl leading-tight">
                {previewTarget.title || 'Untitled Story'}
              </h3>

              {previewTarget.subtitle && (
                <p
                  className={`text-base leading-relaxed ${
                    isJournal ? 'text-[#5e6d69]' : 'text-white/80'
                  }`}
                >
                  {previewTarget.subtitle}
                </p>
              )}

              {previewTarget.externalLink && (
                <a
                  href={previewTarget.externalLink}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold underline ${
                    isJournal ? 'text-[#915C27]' : 'text-[#e0d2b4]'
                  }`}
                >
                  <span>Visit external link</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              <div className={isJournal ? '' : 'rounded-2xl bg-[#FFFDFC] p-5 text-[#29271F]'}>
                {isRichTextEmpty(previewTarget.contentHtml) ? (
                  <p className="text-xs italic opacity-70">No content added yet.</p>
                ) : (
                  <RichTextContent value={previewTarget.contentHtml} className="text-sm leading-7" />
                )}
              </div>
              </div>
            </div>
            </div>
          </Modal>
        )
      })()}

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title={`Delete ${singularName}`}
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        detailsList={[
          `Channel: ${moduleName}`,
          `Route: ${publicBasePath}/${deleteTarget?.slug ?? ''}`,
          'Media Library assets uploaded for this entry will stay safely in the Media Library.',
        ]}
        confirmLabel={`Delete ${singularName}`}
        variant="danger"
        isSubmitting={deleting}
      />
    </div>
  )
}
