import { formatRichTextHtml, isRichTextEmpty } from '../../lib/richText'

interface RichTextContentProps {
  value?: string | null
  className?: string
  emptyFallback?: string
}

export function RichTextContent({
  value,
  className = '',
  emptyFallback,
}: RichTextContentProps) {
  if (isRichTextEmpty(value)) {
    if (!emptyFallback) return null
    return <p className={className}>{emptyFallback}</p>
  }

  const cleanHtml = formatRichTextHtml(value)

  return (
    <div
      className={`rich-text-content ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
    />
  )
}
