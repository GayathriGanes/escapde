import React, { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'

interface CopyUrlButtonProps {
  url: string
  label?: string
  className?: string
}

/**
 * Shared copy-to-clipboard button for public website URLs in Admin previews.
 */
export const CopyUrlButton: React.FC<CopyUrlButtonProps> = ({
  url,
  label = 'Copy URL',
  className = '',
}) => {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setCopied(false)
  }, [url])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={url}
      className={
        className ||
        'inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors'
      }
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#505C28]" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  )
}
