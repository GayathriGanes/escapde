import { useState } from 'react'
import { mergeAttributes, Node } from '@tiptap/core'
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { normalizeVideoEmbedUrl } from '../../lib/richText'

const SIZE_PRESETS: ReadonlyArray<[string, string]> = [
  ['40%', 'Small'],
  ['65%', 'Medium'],
  ['85%', 'Large'],
  ['100%', 'Full'],
]

function normalizeWidthPercent(raw: unknown, fallback = '85%'): string {
  const str = String(raw || '').trim()
  const match = str.match(/^(\d{2,3})%$/)
  if (!match) return fallback
  const clamped = Math.min(100, Math.max(25, Number(match[1])))
  return `${clamped}%`
}

function FigureImageNodeView({ node, updateAttributes, deleteNode, editor }: ReactNodeViewProps) {
  const src = String(node.attrs.src || '')
  const alt = String(node.attrs.alt || '')
  const caption = String(node.attrs.caption || '')
  const align = (String(node.attrs.align || 'center') as 'left' | 'center' | 'right' | 'full')
  const width = align === 'full' ? '100%' : normalizeWidthPercent(node.attrs.width, '85%')
  const widthNumeric = parseInt(width, 10) || 85
  const editable = editor.isEditable

  const [editingMeta, setEditingMeta] = useState(false)
  const [draftAlt, setDraftAlt] = useState(alt)
  const [draftCaption, setDraftCaption] = useState(caption)

  const saveMeta = () => {
    updateAttributes({
      alt: draftAlt.trim(),
      caption: draftCaption.trim(),
    })
    setEditingMeta(false)
  }

  const alignMarginClass =
    align === 'left'
      ? 'mr-auto'
      : align === 'right'
        ? 'ml-auto'
        : 'mx-auto'

  return (
    <NodeViewWrapper className="my-5" contentEditable={false}>
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-2.5 max-w-full overflow-hidden">
        <div
          style={{ maxWidth: width }}
          className={`max-w-full transition-all ${alignMarginClass}`}
        >
          <img
            src={src}
            alt={alt}
            className="w-full max-h-[460px] rounded-xl object-cover bg-[#F2EEE7]"
          />

          {caption && !editingMeta && (
            <p className="mt-2 px-1 text-center text-xs italic text-[#746B60] break-words">
              {caption}
            </p>
          )}
        </div>

        {editable && !editingMeta && (
          <div className="mt-2.5 flex flex-col gap-2 border-t border-[#E8E2D8] pt-2.5 text-[11px] w-full min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[#746B60] mr-1">
                  Align:
                </span>
                {(['left', 'center', 'right', 'full'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() =>
                      updateAttributes({
                        align: pos,
                        ...(pos === 'full' ? { width: '100%' } : {}),
                      })
                    }
                    className={`rounded-md px-2 py-0.5 font-medium capitalize transition-colors ${
                      align === pos
                        ? 'bg-[#915C27] text-white'
                        : 'bg-[#FFFDFC] text-[#514A41] border border-[#DDD6CB] hover:bg-[#F2EEE7]'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraftAlt(alt)
                    setDraftCaption(caption)
                    setEditingMeta(true)
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-0.5 font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Alt / Caption</span>
                </button>
                <button
                  type="button"
                  onClick={deleteNode}
                  title="Remove image"
                  className="inline-flex items-center gap-1 rounded-md border border-[#D8B4AD] bg-[#FCF0ED] px-2 py-0.5 font-semibold text-[#A33E32] hover:bg-[#F9DFD9]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#E8E2D8]/70 pt-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#746B60]">
                Size ({width}):
              </span>
              <div className="flex items-center gap-1">
                {SIZE_PRESETS.map(([presetVal, presetLabel]) => (
                  <button
                    key={presetVal}
                    type="button"
                    onClick={() =>
                      updateAttributes({
                        width: presetVal,
                        ...(presetVal === '100%' ? { align: 'full' } : align === 'full' ? { align: 'center' } : {}),
                      })
                    }
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      width === presetVal
                        ? 'bg-[#292F17] text-white'
                        : 'bg-[#FFFDFC] text-[#514A41] border border-[#DDD6CB] hover:bg-[#F2EEE7]'
                    }`}
                  >
                    {presetLabel}
                  </button>
                ))}
              </div>
              <input
                type="range"
                aria-label="Resize image width"
                min={30}
                max={100}
                step={5}
                value={widthNumeric}
                onChange={(e) => {
                  const pct = `${e.target.value}%`
                  updateAttributes({
                    width: pct,
                    ...(pct === '100%' ? { align: 'full' } : align === 'full' ? { align: 'center' } : {}),
                  })
                }}
                className="h-1.5 w-28 accent-[#915C27] cursor-pointer"
              />
            </div>
          </div>
        )}

        {editable && editingMeta && (
          <div className="mt-2.5 space-y-2 rounded-xl border border-[#E5DEC9] bg-[#FFFDFC] p-3 text-xs">
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-[#746B60]">
                Image Alt Text (SEO &amp; Accessibility)
              </span>
              <input
                type="text"
                value={draftAlt}
                onChange={(e) => setDraftAlt(e.target.value)}
                placeholder="Describe this image..."
                className="w-full rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-2.5 py-1.5 text-xs text-[#29271F]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-[#746B60]">
                Caption (Optional)
              </span>
              <input
                type="text"
                value={draftCaption}
                onChange={(e) => setDraftCaption(e.target.value)}
                placeholder="Write a photo caption..."
                className="w-full rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-2.5 py-1.5 text-xs text-[#29271F]"
              />
            </label>
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-medium text-[#514A41]"
              >
                <X className="h-3 w-3" />
                Cancel
              </button>
              <button
                type="button"
                onClick={saveMeta}
                className="inline-flex items-center gap-1 rounded-lg bg-[#915C27] px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                <Check className="h-3 w-3" />
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  )
}

function MediaVideoNodeView({ node, updateAttributes, deleteNode, editor }: ReactNodeViewProps) {
  const kind = String(node.attrs.kind || 'video') as 'video' | 'embed'
  const src = String(node.attrs.src || '')
  const caption = String(node.attrs.caption || '')
  const editable = editor.isEditable

  const [editingCaption, setEditingCaption] = useState(false)
  const [draftCaption, setDraftCaption] = useState(caption)

  return (
    <NodeViewWrapper className="my-5" contentEditable={false}>
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-2.5">
        {kind === 'embed' ? (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#12150c]">
            <iframe
              src={src}
              title={caption || 'Embedded video'}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <video
            src={src}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[460px] rounded-xl bg-[#12150c]"
          />
        )}

        {caption && !editingCaption && (
          <p className="mt-2 px-1 text-center text-xs italic text-[#746B60]">{caption}</p>
        )}

        {editable && !editingCaption && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E2D8] pt-2 text-[11px]">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#746B60]">
              {kind === 'embed' ? 'Embedded Video' : 'Uploaded Video'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDraftCaption(caption)
                  setEditingCaption(true)
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-0.5 font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
              >
                <Pencil className="h-3 w-3" />
                <span>Caption</span>
              </button>
              <button
                type="button"
                onClick={deleteNode}
                title="Remove video"
                className="inline-flex items-center gap-1 rounded-md border border-[#D8B4AD] bg-[#FCF0ED] px-2 py-0.5 font-semibold text-[#A33E32] hover:bg-[#F9DFD9]"
              >
                <Trash2 className="h-3 w-3" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        )}

        {editable && editingCaption && (
          <div className="mt-2.5 space-y-2 rounded-xl border border-[#E5DEC9] bg-[#FFFDFC] p-3 text-xs">
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-[#746B60]">
                Video Caption (Optional)
              </span>
              <input
                type="text"
                value={draftCaption}
                onChange={(e) => setDraftCaption(e.target.value)}
                placeholder="Write a caption for this video..."
                className="w-full rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-2.5 py-1.5 text-xs text-[#29271F]"
              />
            </label>
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setEditingCaption(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-medium text-[#514A41]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAttributes({ caption: draftCaption.trim() })
                  setEditingCaption(false)
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#915C27] px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  )
}

export const EditorialFigureImage = Node.create({
  name: 'editorialFigureImage',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
      align: { default: 'center' },
      width: { default: '85%' },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-media-type="image"]',
        getAttrs: (el) => {
          const dom = el as HTMLElement
          const img = dom.querySelector('img')
          if (!img) return false
          const align = dom.getAttribute('data-align') || 'center'
          return {
            src: img.getAttribute('src') || '',
            alt: img.getAttribute('alt') || '',
            caption: dom.querySelector('figcaption')?.textContent?.trim() || '',
            align,
            width: normalizeWidthPercent(
              dom.getAttribute('data-width'),
              align === 'full' ? '100%' : '85%',
            ),
          }
        },
      },
      {
        tag: 'img[src]',
        getAttrs: (el) => {
          const dom = el as HTMLElement
          return {
            src: dom.getAttribute('src') || '',
            alt: dom.getAttribute('alt') || '',
            caption: '',
            align: 'center',
            width: '85%',
          }
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const src = String(HTMLAttributes.src || '')
    const alt = String(HTMLAttributes.alt || '')
    const caption = String(HTMLAttributes.caption || '').trim()
    const align = String(HTMLAttributes.align || 'center')
    const width =
      align === 'full' ? '100%' : normalizeWidthPercent(HTMLAttributes.width, '85%')

    const imgAttrs = mergeAttributes({ src, alt, loading: 'lazy' })
    const figureAttrs: Record<string, string> = {
      'data-media-type': 'image',
      'data-align': align,
      'data-width': width,
    }
    if (caption) {
      return ['figure', figureAttrs, ['img', imgAttrs], ['figcaption', {}, caption]]
    }
    return ['figure', figureAttrs, ['img', imgAttrs]]
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureImageNodeView)
  },
})

export const EditorialMediaVideo = Node.create({
  name: 'editorialMediaVideo',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      kind: { default: 'video' },
      src: { default: '' },
      caption: { default: '' },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-media-type="video"]',
        getAttrs: (el) => {
          const dom = el as HTMLElement
          const video = dom.querySelector('video')
          if (!video) return false
          return {
            kind: 'video',
            src: video.getAttribute('src') || '',
            caption: dom.querySelector('figcaption')?.textContent?.trim() || '',
          }
        },
      },
      {
        tag: 'figure[data-media-type="embed"]',
        getAttrs: (el) => {
          const dom = el as HTMLElement
          const iframe = dom.querySelector('iframe')
          const normalized = normalizeVideoEmbedUrl(iframe?.getAttribute('src') || '')
          if (!normalized) return false
          return {
            kind: 'embed',
            src: normalized,
            caption: dom.querySelector('figcaption')?.textContent?.trim() || '',
          }
        },
      },
      {
        tag: 'video[src]',
        getAttrs: (el) => {
          const dom = el as HTMLElement
          return {
            kind: 'video',
            src: dom.getAttribute('src') || '',
            caption: '',
          }
        },
      },
      {
        tag: 'iframe[src]',
        getAttrs: (el) => {
          const dom = el as HTMLElement
          const normalized = normalizeVideoEmbedUrl(dom.getAttribute('src') || '')
          if (!normalized) return false
          return {
            kind: 'embed',
            src: normalized,
            caption: '',
          }
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const kind = String(HTMLAttributes.kind || 'video')
    const src = String(HTMLAttributes.src || '')
    const caption = String(HTMLAttributes.caption || '').trim()

    if (kind === 'embed') {
      const iframeAttrs = {
        src,
        title: caption || 'Embedded video',
        allow:
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
        allowfullscreen: 'allowfullscreen',
        loading: 'lazy',
        referrerpolicy: 'strict-origin-when-cross-origin',
      }
      return caption
        ? [
            'figure',
            { 'data-media-type': 'embed' },
            ['iframe', iframeAttrs],
            ['figcaption', {}, caption],
          ]
        : ['figure', { 'data-media-type': 'embed' }, ['iframe', iframeAttrs]]
    }

    const videoAttrs = {
      src,
      controls: 'controls',
      playsinline: 'playsinline',
      preload: 'metadata',
    }
    return caption
      ? [
          'figure',
          { 'data-media-type': 'video' },
          ['video', videoAttrs],
          ['figcaption', {}, caption],
        ]
      : ['figure', { 'data-media-type': 'video' }, ['video', videoAttrs]]
  },

  addNodeView() {
    return ReactNodeViewRenderer(MediaVideoNodeView)
  },
})
