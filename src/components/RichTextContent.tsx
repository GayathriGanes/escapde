import { formatRichTextHtml, isRichTextEmpty } from '@/lib/rich-text'

interface RichTextContentProps {
  value?: string | null
  className?: string
  inverse?: boolean
}

export function RichTextContent({
  value,
  className = '',
  inverse = false,
}: RichTextContentProps) {
  if (isRichTextEmpty(value)) {
    return null
  }

  const cleanHtml = formatRichTextHtml(value)
  const variantClass = inverse ? 'rich-text-content rich-text-content-inverse' : 'rich-text-content'

  return (
    <div
      className={`${variantClass} ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
    />
  )
}
