import React, { useEffect, useState } from 'react'
import { CheckCircle2, Film, Image as ImageIcon, Search, Upload } from 'lucide-react'
import { ApiError, mediaApi, type ApiMedia } from '../../lib/api'
import { isVideoAssetUrlOrMime } from '../../lib/richText'
import { Modal } from './Modal'

interface MediaPickerModalProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (media: ApiMedia) => void
  title?: string
  subtitle?: string
  mediaKind?: 'all' | 'image' | 'video'
  selectedMediaId?: string | null
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  title = 'Select Media from Library',
  subtitle = 'Pick an existing asset or upload a new file directly to ImageKit.',
  mediaKind = 'all',
  selectedMediaId = null,
}) => {
  const [mediaList, setMediaList] = useState<ApiMedia[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let active = true
    setLoading(true)
    setError(null)
    mediaApi
      .list()
      .then((res) => {
        if (active) setMediaList(res.media)
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Unable to load media library.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isOpen])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploading(true)
    setError(null)
    try {
      const { media } = await mediaApi.uploadFile(file)
      setMediaList((prev) => [media, ...prev])
      onSelect(media)
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const acceptTypes =
    mediaKind === 'image'
      ? 'image/jpeg,image/png,image/webp,image/gif'
      : mediaKind === 'video'
        ? 'video/mp4,video/webm,video/quicktime'
        : 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime'

  const filtered = mediaList.filter((item) => {
    const isVideo = isVideoAssetUrlOrMime(item.url, item.mimeType)
    if (mediaKind === 'image' && isVideo) return false
    if (mediaKind === 'video' && !isVideo) return false
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return (
      item.filename.toLowerCase().includes(q) ||
      (item.alt || '').toLowerCase().includes(q)
    )
  })

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle} maxWidth="3xl">
      <div className="space-y-4 text-xs text-[#29271F]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#746B60]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by filename or alt text..."
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2 pl-8 pr-3 text-xs text-[#29271F]"
            />
          </div>

          <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shrink-0">
            <Upload className="h-3.5 w-3.5" />
            <span>
              {uploading
                ? 'Uploading...'
                : mediaKind === 'video'
                  ? 'Upload Video'
                  : mediaKind === 'image'
                    ? 'Upload Image'
                    : 'Upload Image / Video'}
            </span>
            <input
              type="file"
              accept={acceptTypes}
              className="hidden"
              disabled={uploading}
              onChange={handleUpload}
            />
          </label>
        </div>

        {error && (
          <div className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-3.5 py-2.5 text-xs text-[#A33E32]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-xs text-[#746B60]">
            Loading Media Library assets...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] py-12 text-center space-y-1.5">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EEE7] text-[#746B60]">
              {mediaKind === 'video' ? (
                <Film className="h-5 w-5" />
              ) : (
                <ImageIcon className="h-5 w-5" />
              )}
            </div>
            <p className="font-semibold text-[#29271F]">
              No matching {mediaKind === 'video' ? 'video' : mediaKind === 'image' ? 'image' : 'media'} assets found
            </p>
            <p className="text-[11px] text-[#746B60]">
              Use the upload button above to add a new file to your Media Library.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const isVideo = isVideoAssetUrlOrMime(item.url, item.mimeType)
              const selected = item.id === selectedMediaId
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item)
                    onClose()
                  }}
                  className={`group min-w-0 text-left rounded-xl border overflow-hidden transition-all ${
                    selected
                      ? 'border-[#915C27] ring-2 ring-[#915C27]/25 bg-[#FBF6EF]'
                      : 'border-[#DDD6CB] bg-[#FFFDFC] hover:border-[#915C27]'
                  }`}
                >
                  <div className="relative aspect-video bg-[#F2EEE7] overflow-hidden">
                    {isVideo ? (
                      <video
                        src={item.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.alt}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                      />
                    )}
                    <span className="absolute top-1.5 left-1.5 rounded bg-[#29271F]/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#FFFDFC]">
                      {isVideo ? 'Video' : 'Image'}
                    </span>
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-[#915C27] p-0.5 text-white">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="font-semibold text-[11px] text-[#29271F] truncate">
                      {item.filename}
                    </p>
                    <p className="text-[10px] text-[#746B60] truncate">{item.alt || 'No alt text'}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </Modal>
  )
}
