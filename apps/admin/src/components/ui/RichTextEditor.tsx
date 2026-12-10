import { useEffect, useRef, useState, type FormEvent } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react'
import { formatRichTextHtml, isRichTextEmpty, sanitizeRichText } from '../../lib/richText'

interface RichTextEditorProps {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  compact?: boolean
  minHeightClass?: string
  disabled?: boolean
  ariaLabel?: string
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
}: RichTextEditorProps) {
  const lastEmittedRef = useRef<string>(value ?? '')
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false)
  const [linkUrlInput, setLinkUrlInput] = useState('https://')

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
    ],
    content: formatRichTextHtml(value),
    editable: !disabled,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: `rich-text-prose focus:outline-none ${
          minHeightClass ?? (compact ? 'min-h-[84px]' : 'min-h-[128px]')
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

  const toolbarBtnClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-md border px-1.5 py-1 text-[11px] font-medium transition-colors ${
      active
        ? 'border-[#915C27] bg-[#F4E7D5] text-[#915C27]'
        : 'border-transparent text-[#514A41] hover:border-[#DDD6CB] hover:bg-[#FFFDFC] hover:text-[#29271F]'
    } disabled:opacity-35 disabled:cursor-not-allowed`

  return (
    <div
      className={`rich-text-editor rounded-xl border border-[#8E8476] bg-[#FFFDFC] overflow-hidden focus-within:border-[#915C27] focus-within:ring-2 focus-within:ring-[#915C27]/15 ${
        disabled ? 'opacity-70 bg-[#FAF8F4]' : ''
      }`}
    >
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#E5DEC9] bg-[#FAF8F4] px-2 py-1.5">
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
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5DEC9] bg-[#FBF6EF] px-2.5 py-2">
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
            className="flex-1 min-w-[180px] h-7 rounded-md border border-[#8E8476] bg-[#FFFDFC] px-2.5 text-xs text-[#29271F]"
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
      <div className={`relative ${compact ? 'px-2.5 py-2' : 'px-3 py-2.5'}`}>
        {editor.isEmpty && (
          <p className="pointer-events-none select-none absolute left-3 top-2.5 right-3 text-xs text-[#8E8476] truncate">
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
