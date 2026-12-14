import { useEffect, useRef, useState, type FormEvent } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
  Video,
} from 'lucide-react'
import {
  formatRichTextHtml,
  isRichTextEmpty,
  normalizeVideoEmbedUrl,
  sanitizeRichText,
} from '../../lib/richText'
import type { ApiMedia } from '../../lib/api'
import { EditorialFigureImage, EditorialMediaVideo } from './editorialRichNodes'
import { MediaPickerModal } from './MediaPickerModal'
import { Modal } from './Modal'

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  compact?: boolean
  minHeightClass?: string
  disabled?: boolean
  ariaLabel?: string
  enableMediaTools?: boolean
  variant?: 'default' | 'document'
}

function normalizeLinkHref(rawUrl: string): string | null {
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed
  }
  return `https://${trimmed}`
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write formatted description...',
  compact = false,
  minHeightClass,
  disabled = false,
  ariaLabel,
  enableMediaTools = false,
  variant = 'default',
}: RichTextEditorProps) {
  const isDocumentMode = variant === 'document'
  const lastEmittedRef = useRef<string>(value ?? '')
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false)
  const [linkUrlInput, setLinkUrlInput] = useState('https://')

  // Inline image insert workflow (enabled when enableMediaTools = true)
  const [imageModalOpen, setImageModalOpen] = useState(false)
  const [imagePickerOpen, setImagePickerOpen] = useState(false)
  const [pendingImageSrc, setPendingImageSrc] = useState('')
  const [pendingImageAlt, setPendingImageAlt] = useState('')
  const [pendingImageCaption, setPendingImageCaption] = useState('')
  const [pendingImageAlign, setPendingImageAlign] = useState<'left' | 'center' | 'right' | 'full'>(
    'center',
  )
  const [pendingImageWidth, setPendingImageWidth] = useState('85%')
  const [imageInsertError, setImageInsertError] = useState<string | null>(null)

  // Inline video insert workflow (enabled when enableMediaTools = true)
  const [videoModalOpen, setVideoModalOpen] = useState(false)
  const [videoPickerOpen, setVideoPickerOpen] = useState(false)
  const [videoMode, setVideoMode] = useState<'embed' | 'library'>('embed')
  const [pendingEmbedUrl, setPendingEmbedUrl] = useState('')
  const [pendingVideoSrc, setPendingVideoSrc] = useState('')
  const [pendingVideoLabel, setPendingVideoLabel] = useState('')
  const [pendingVideoCaption, setPendingVideoCaption] = useState('')
  const [videoInsertError, setVideoInsertError] = useState<string | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3, 4],
        },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          HTMLAttributes: {
            rel: 'noopener noreferrer',
            target: '_blank',
          },
        },
        code: false,
        codeBlock: false,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      ...(enableMediaTools ? [EditorialFigureImage, EditorialMediaVideo] : []),
    ],
    content: formatRichTextHtml(value),
    editable: !disabled,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: `rich-text-prose focus:outline-none ${
          isDocumentMode ? 'text-[16px] leading-[1.75]' : ''
        } ${
          minHeightClass ?? (compact ? 'min-h-[84px]' : isDocumentMode ? 'min-h-[52vh]' : 'min-h-[128px]')
        }`,
        ...(ariaLabel ? { 'aria-label': ariaLabel } : {}),
      },
      transformPastedHTML: (html) => sanitizeRichText(html) || html,
    },
    onUpdate: ({ editor: activeEditor }) => {
      const html = activeEditor.getHTML()
      const nextValue = isRichTextEmpty(html) ? '' : html
      lastEmittedRef.current = nextValue
      onChange(nextValue)
    },
    onBlur: ({ editor: activeEditor }) => {
      const html = activeEditor.getHTML()
      const cleaned = sanitizeRichText(html)
      if (cleaned !== lastEmittedRef.current) {
        lastEmittedRef.current = cleaned
        onChange(cleaned)
      }
    },
  })

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!disabled)
  }, [editor, disabled])

  useEffect(() => {
    if (!editor) return
    const normalizedProp = value ?? ''
    if (normalizedProp === lastEmittedRef.current) return

    const nextHtml = formatRichTextHtml(normalizedProp)
    const currentHtml = isRichTextEmpty(editor.getHTML()) ? '' : sanitizeRichText(editor.getHTML())
    lastEmittedRef.current = normalizedProp
    if (nextHtml !== currentHtml) {
      editor.commands.setContent(nextHtml, { emitUpdate: false })
    }
  }, [editor, value])

  if (!editor) {
    return (
      <div
        className={`rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-3 text-xs text-[#8E8476] ${
          minHeightClass ?? (compact ? 'min-h-[120px]' : 'min-h-[168px]')
        }`}
      >
        Loading editor...
      </div>
    )
  }

  const currentHeadingValue = editor.isActive('heading', { level: 2 })
    ? 'h2'
    : editor.isActive('heading', { level: 3 })
      ? 'h3'
      : editor.isActive('heading', { level: 4 })
        ? 'h4'
        : 'p'

  const handleHeadingChange = (nextBlock: string) => {
    const chain = editor.chain().focus()
    if (nextBlock === 'h2') {
      chain.setHeading({ level: 2 }).run()
    } else if (nextBlock === 'h3') {
      chain.setHeading({ level: 3 }).run()
    } else if (nextBlock === 'h4') {
      chain.setHeading({ level: 4 }).run()
    } else {
      chain.setParagraph().run()
    }
  }

  const openLinkPopover = () => {
    const existingHref = editor.getAttributes('link').href as string | undefined
    setLinkUrlInput(existingHref || 'https://')
    setLinkPopoverOpen((prev) => !prev)
  }

  const applyLink = (e?: FormEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    const normalized = normalizeLinkHref(linkUrlInput)
    if (!normalized) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      setLinkPopoverOpen(false)
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run()
    setLinkPopoverOpen(false)
  }

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    setLinkPopoverOpen(false)
  }

  const openInsertImageModal = () => {
    setPendingImageSrc('')
    setPendingImageAlt('')
    setPendingImageCaption('')
    setPendingImageAlign('center')
    setPendingImageWidth('85%')
    setImageInsertError(null)
    setImageModalOpen(true)
  }

  const handlePickedImage = (media: ApiMedia) => {
    setPendingImageSrc(media.url)
    setPendingImageAlt((prev) => prev || media.alt || media.filename.replace(/\.[^.]+$/, ''))
    setImageInsertError(null)
  }

  const confirmInsertImage = () => {
    const src = pendingImageSrc.trim()
    if (!src) {
      setImageInsertError('Choose an image from the Media Library or paste a valid URL.')
      return
    }
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'editorialFigureImage',
        attrs: {
          src,
          alt: pendingImageAlt.trim(),
          caption: pendingImageCaption.trim(),
          align: pendingImageAlign,
          width: pendingImageAlign === 'full' ? '100%' : pendingImageWidth,
        },
      })
      .run()
    setImageModalOpen(false)
  }

  const openInsertVideoModal = () => {
    setVideoMode('embed')
    setPendingEmbedUrl('')
    setPendingVideoSrc('')
    setPendingVideoLabel('')
    setPendingVideoCaption('')
    setVideoInsertError(null)
    setVideoModalOpen(true)
  }

  const handlePickedVideo = (media: ApiMedia) => {
    setVideoMode('library')
    setPendingVideoSrc(media.url)
    setPendingVideoLabel(media.filename)
    setVideoInsertError(null)
  }

  const confirmInsertVideo = () => {
    if (videoMode === 'embed') {
      const normalized = normalizeVideoEmbedUrl(pendingEmbedUrl)
      if (!normalized) {
        setVideoInsertError('Enter a valid YouTube or Vimeo video link.')
        return
      }
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'editorialMediaVideo',
          attrs: {
            kind: 'embed',
            src: normalized,
            caption: pendingVideoCaption.trim(),
          },
        })
        .run()
      setVideoModalOpen(false)
      return
    }

    const videoSrc = pendingVideoSrc.trim()
    if (!videoSrc) {
      setVideoInsertError('Upload or select a video file from the Media Library.')
      return
    }
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'editorialMediaVideo',
        attrs: {
          kind: 'video',
          src: videoSrc,
          caption: pendingVideoCaption.trim(),
        },
      })
      .run()
    setVideoModalOpen(false)
  }

  const toolbarBtnClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-md border px-1.5 py-1 text-[11px] font-medium transition-colors ${
      active
        ? 'border-[#915C27] bg-[#F4E7D5] text-[#915C27]'
        : 'border-transparent text-[#514A41] hover:border-[#DDD6CB] hover:bg-[#FFFDFC] hover:text-[#29271F]'
    } disabled:opacity-35 disabled:cursor-not-allowed`

  return (
    <div
      className={
        isDocumentMode
          ? `rich-text-editor rich-text-editor-document min-w-0 max-w-full bg-transparent ${disabled ? 'opacity-70' : ''}`
          : `rich-text-editor min-w-0 max-w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] overflow-hidden focus-within:border-[#915C27] focus-within:ring-2 focus-within:ring-[#915C27]/15 ${
              disabled ? 'opacity-70 bg-[#FAF8F4]' : ''
            }`
      }
    >
      {/* Formatting Toolbar */}
      <div
        className={
          isDocumentMode
            ? 'sticky top-0 sm:top-2 z-20 flex flex-wrap items-center gap-1 rounded-xl border border-[#E5DEC9] bg-[#FAF8F4]/95 px-2 sm:px-3 py-2 shadow-xs backdrop-blur-md max-w-full'
            : 'flex flex-wrap items-center gap-1 border-b border-[#E5DEC9] bg-[#FAF8F4] px-2 py-1.5 max-w-full'
        }
      >
        <select
          aria-label="Text block style"
          value={currentHeadingValue}
          disabled={disabled}
          onChange={(e) => handleHeadingChange(e.target.value)}
          className="h-7 rounded-md border border-[#DDD6CB] bg-[#FFFDFC] px-1.5 text-[11px] font-semibold text-[#29271F] focus:border-[#915C27] focus:outline-none"
        >
          <option value="p">Paragraph</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
        </select>

        <span className="mx-0.5 h-4 w-px bg-[#DDD6CB]" aria-hidden="true" />

        <button
          type="button"
          title="Bold"
          aria-label="Bold"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={toolbarBtnClass(editor.isActive('bold'))}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Italic"
          aria-label="Italic"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={toolbarBtnClass(editor.isActive('italic'))}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Underline"
          aria-label="Underline"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={toolbarBtnClass(editor.isActive('underline'))}
        >
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Strikethrough"
          aria-label="Strikethrough"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={toolbarBtnClass(editor.isActive('strike'))}
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-4 w-px bg-[#DDD6CB]" aria-hidden="true" />

        <button
          type="button"
          title="Bullet list"
          aria-label="Bullet list"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={toolbarBtnClass(editor.isActive('bulletList'))}
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Numbered list"
          aria-label="Numbered list"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={toolbarBtnClass(editor.isActive('orderedList'))}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        {enableMediaTools && (
          <button
            type="button"
            title="Blockquote"
            aria-label="Blockquote"
            disabled={disabled}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={toolbarBtnClass(editor.isActive('blockquote'))}
          >
            <Quote className="h-3.5 w-3.5" />
          </button>
        )}

        <span className="mx-0.5 h-4 w-px bg-[#DDD6CB]" aria-hidden="true" />

        <button
          type="button"
          title="Align left"
          aria-label="Align left"
          disabled={disabled}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={toolbarBtnClass(
            editor.isActive({ textAlign: 'left' }) ||
              (!editor.isActive({ textAlign: 'center' }) &&
                !editor.isActive({ textAlign: 'right' })),
          )}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Align center"
          aria-label="Align center"
          disabled={disabled}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={toolbarBtnClass(editor.isActive({ textAlign: 'center' }))}
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Align right"
          aria-label="Align right"
          disabled={disabled}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={toolbarBtnClass(editor.isActive({ textAlign: 'right' }))}
        >
          <AlignRight className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-4 w-px bg-[#DDD6CB]" aria-hidden="true" />

        <button
          type="button"
          title="Insert or edit hyperlink"
          aria-label="Insert or edit hyperlink"
          disabled={disabled}
          onClick={openLinkPopover}
          className={toolbarBtnClass(linkPopoverOpen || editor.isActive('link'))}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
        {editor.isActive('link') && (
          <button
            type="button"
            title="Remove hyperlink"
            aria-label="Remove hyperlink"
            disabled={disabled}
            onClick={removeLink}
            className={toolbarBtnClass(false)}
          >
            <Unlink className="h-3.5 w-3.5" />
          </button>
        )}

        {enableMediaTools && (
          <>
            <span className="mx-0.5 h-4 w-px bg-[#DDD6CB]" aria-hidden="true" />
            <button
              type="button"
              title="Insert Image"
              aria-label="Insert Image"
              disabled={disabled}
              onClick={openInsertImageModal}
              className="inline-flex items-center gap-1 rounded-md border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-1 text-[11px] font-semibold text-[#514A41] hover:border-[#915C27] hover:text-[#915C27] transition-colors"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Image</span>
            </button>
            <button
              type="button"
              title="Insert Video or Embed"
              aria-label="Insert Video"
              disabled={disabled}
              onClick={openInsertVideoModal}
              className="inline-flex items-center gap-1 rounded-md border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-1 text-[11px] font-semibold text-[#514A41] hover:border-[#915C27] hover:text-[#915C27] transition-colors"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Video</span>
            </button>
          </>
        )}

        <button
          type="button"
          title="Clear formatting"
          aria-label="Clear formatting"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().unsetTextAlign().run()
          }
          className={toolbarBtnClass(false)}
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-4 w-px bg-[#DDD6CB]" aria-hidden="true" />

        <button
          type="button"
          title="Undo"
          aria-label="Undo"
          disabled={disabled || !editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
          className={toolbarBtnClass(false)}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Redo"
          aria-label="Redo"
          disabled={disabled || !editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
          className={toolbarBtnClass(false)}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Inline Hyperlink Popover */}
      {linkPopoverOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5DEC9] bg-[#FBF6EF] px-2.5 py-2 mt-1.5 rounded-xl">
          <input
            type="url"
            value={linkUrlInput}
            onChange={(e) => setLinkUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                applyLink()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                setLinkPopoverOpen(false)
              }
            }}
            placeholder="https://example.com"
            className="w-full sm:w-auto sm:flex-1 min-w-0 h-8 rounded-md border border-[#8E8476] bg-[#FFFDFC] px-2.5 text-xs text-[#29271F]"
            autoFocus
          />
          <button
            type="button"
            onClick={() => applyLink()}
            className="h-7 rounded-md bg-[#915C27] px-2.5 text-[11px] font-semibold text-white hover:bg-[#7A4B1E]"
          >
            Apply Link
          </button>
          {editor.isActive('link') && (
            <button
              type="button"
              onClick={removeLink}
              className="h-7 rounded-md border border-[#D8B4AD] bg-[#FCF0ED] px-2.5 text-[11px] font-semibold text-[#A33E32] hover:bg-[#F9DFD9]"
            >
              Remove
            </button>
          )}
          <button
            type="button"
            onClick={() => setLinkPopoverOpen(false)}
            className="h-7 rounded-md border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 text-[11px] font-medium text-[#514A41] hover:bg-[#F2EEE7]"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Editable Content Area */}
      <div
        className={`relative min-w-0 max-w-full ${
          isDocumentMode ? 'pt-5 sm:pt-6 pb-16 sm:pb-20 px-0.5 sm:px-1' : compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
        }`}
      >
        {editor.isEmpty && (
          <p
            className={`pointer-events-none select-none absolute text-[#8E8476] line-clamp-3 pr-2 leading-relaxed ${
              isDocumentMode ? 'left-0.5 sm:left-1 top-5 sm:top-6 right-1 text-sm sm:text-base' : 'left-3 top-2.5 right-3 text-xs'
            }`}
          >
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} />
      </div>

      {/* Insert Image Modal */}
      {enableMediaTools && (
        <>
          <Modal
            isOpen={imageModalOpen}
            onClose={() => setImageModalOpen(false)}
            title="Insert Image into Content"
            subtitle="Pick an image from Media Library (or upload to ImageKit) and configure alt text, caption, and alignment."
            maxWidth="lg"
          >
            <div className="space-y-4 text-xs text-[#29271F]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImagePickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#74481E]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Choose / Upload from Media Library</span>
                </button>
              </div>

              {pendingImageSrc && (
                <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-2.5">
                  <img
                    src={pendingImageSrc}
                    alt={pendingImageAlt || 'Preview'}
                    className="max-h-48 w-full rounded-lg object-cover"
                  />
                </div>
              )}

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                  Image URL *
                </span>
                <input
                  type="url"
                  value={pendingImageSrc}
                  onChange={(e) => {
                    setPendingImageSrc(e.target.value)
                    setImageInsertError(null)
                  }}
                  placeholder="Selected Media Library URL or https://..."
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                    Alt Text (SEO)
                  </span>
                  <input
                    type="text"
                    value={pendingImageAlt}
                    onChange={(e) => setPendingImageAlt(e.target.value)}
                    placeholder="Describe this photo..."
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                    Alignment
                  </span>
                  <select
                    value={pendingImageAlign}
                    onChange={(e) => {
                      const nextAlign = e.target.value as 'left' | 'center' | 'right' | 'full'
                      setPendingImageAlign(nextAlign)
                      if (nextAlign === 'full') setPendingImageWidth('100%')
                    }}
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  >
                    <option value="center">Centered</option>
                    <option value="full">Full Width</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                    Image Size
                  </span>
                  <select
                    value={pendingImageWidth}
                    disabled={pendingImageAlign === 'full'}
                    onChange={(e) => setPendingImageWidth(e.target.value)}
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs disabled:opacity-60"
                  >
                    <option value="40%">Small (40%)</option>
                    <option value="65%">Medium (65%)</option>
                    <option value="85%">Large (85%)</option>
                    <option value="100%">Full (100%)</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                  Caption (Optional)
                </span>
                <input
                  type="text"
                  value={pendingImageCaption}
                  onChange={(e) => setPendingImageCaption(e.target.value)}
                  placeholder="Optional editorial caption shown below image..."
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                />
              </label>

              {imageInsertError && (
                <p className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-3 py-2 text-xs text-[#A33E32]">
                  {imageInsertError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#E8E2D8] pt-3">
                <button
                  type="button"
                  onClick={() => setImageModalOpen(false)}
                  className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-medium text-[#514A41]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmInsertImage}
                  className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#74481E]"
                >
                  Insert Image
                </button>
              </div>
            </div>
          </Modal>

          <MediaPickerModal
            isOpen={imagePickerOpen}
            onClose={() => setImagePickerOpen(false)}
            onSelect={handlePickedImage}
            mediaKind="image"
            title="Select or Upload Article Image"
          />

          {/* Insert Video Modal */}
          <Modal
            isOpen={videoModalOpen}
            onClose={() => setVideoModalOpen(false)}
            title="Insert Video into Content"
            subtitle="Embed a supported YouTube / Vimeo link or upload / pick an MP4/WebM/MOV video from the Media Library."
            maxWidth="lg"
          >
            <div className="space-y-4 text-xs text-[#29271F]">
              <div className="flex rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setVideoMode('embed')
                    setVideoInsertError(null)
                  }}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    videoMode === 'embed'
                      ? 'bg-[#FFFDFC] text-[#915C27] shadow-xs'
                      : 'text-[#746B60]'
                  }`}
                >
                  YouTube / Vimeo Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVideoMode('library')
                    setVideoInsertError(null)
                  }}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    videoMode === 'library'
                      ? 'bg-[#FFFDFC] text-[#915C27] shadow-xs'
                      : 'text-[#746B60]'
                  }`}
                >
                  Media Library / Upload Video
                </button>
              </div>

              {videoMode === 'embed' ? (
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                    YouTube or Vimeo URL *
                  </span>
                  <input
                    type="url"
                    value={pendingEmbedUrl}
                    onChange={(e) => {
                      setPendingEmbedUrl(e.target.value)
                      setVideoInsertError(null)
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                  />
                </label>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setVideoPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#74481E]"
                  >
                    <Video className="h-3.5 w-3.5" />
                    <span>Choose / Upload Video (MP4, WebM, MOV)</span>
                  </button>
                  {pendingVideoSrc && (
                    <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-2.5 space-y-2">
                      <video
                        src={pendingVideoSrc}
                        controls
                        playsInline
                        preload="metadata"
                        className="max-h-48 w-full rounded-lg bg-[#12150c]"
                      />
                      <p className="text-[11px] font-semibold text-[#514A41] truncate">
                        {pendingVideoLabel || pendingVideoSrc}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#746B60]">
                  Video Caption (Optional)
                </span>
                <input
                  type="text"
                  value={pendingVideoCaption}
                  onChange={(e) => setPendingVideoCaption(e.target.value)}
                  placeholder="Optional caption below video..."
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-xs"
                />
              </label>

              {videoInsertError && (
                <p className="rounded-xl border border-[#F4E7D5] bg-[#FCF0ED] px-3 py-2 text-xs text-[#A33E32]">
                  {videoInsertError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#E8E2D8] pt-3">
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(false)}
                  className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-medium text-[#514A41]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmInsertVideo}
                  className="rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#74481E]"
                >
                  Insert Video
                </button>
              </div>
            </div>
          </Modal>

          <MediaPickerModal
            isOpen={videoPickerOpen}
            onClose={() => setVideoPickerOpen(false)}
            onSelect={handlePickedVideo}
            mediaKind="video"
            title="Select or Upload Article Video"
          />
        </>
      )}
    </div>
  )
}
