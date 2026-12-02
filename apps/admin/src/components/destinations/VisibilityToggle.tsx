import React from 'react'
import { Eye, EyeOff } from 'lucide-react'

interface VisibilityToggleProps {
  visible: boolean
  onChange: (next: boolean) => void
  ariaLabel?: string
  size?: 'xs' | 'sm'
}

export const VisibilityToggle: React.FC<VisibilityToggleProps> = ({
  visible,
  onChange,
  ariaLabel,
  size = 'xs',
}) => {
  const padding = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-2 py-0.5 text-[10px]'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={visible}
      aria-label={ariaLabel || (visible ? 'Show on Website' : 'Hide on Website')}
      onClick={() => onChange(!visible)}
      className={`inline-flex items-center gap-1 rounded-full border font-semibold transition-colors whitespace-nowrap ${padding} ${
        visible
          ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28] hover:bg-[#EAF0D8]'
          : 'border-[#E8CDA9] bg-[#FAF3E4] text-[#82520F] hover:bg-[#F4E7D5]'
      }`}
    >
      {visible ? (
        <>
          <Eye className="h-3 w-3 shrink-0" />
          <span>Show on Website</span>
        </>
      ) : (
        <>
          <EyeOff className="h-3 w-3 shrink-0" />
          <span>Hide on Website</span>
        </>
      )}
    </button>
  )
}
