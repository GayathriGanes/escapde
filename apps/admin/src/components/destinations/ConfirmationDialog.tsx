import React from 'react'
import { AlertTriangle, Archive, CheckCircle2 } from 'lucide-react'
import { Modal } from '../ui/Modal'

interface ConfirmationDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'bronze'
  isSubmitting?: boolean
  detailsList?: string[]
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'warning',
  isSubmitting = false,
  detailsList,
}) => {
  const iconConfig = {
    danger: {
      bg: 'bg-[#FCF0ED] border-[#F4E7D5]',
      icon: <AlertTriangle className="h-5 w-5 text-[#A33E32]" />,
      btn: 'bg-[#A33E32] hover:bg-[#873127] text-[#FFFDFC]',
    },
    warning: {
      bg: 'bg-[#FAF3E4] border-[#E8CDA9]',
      icon: <Archive className="h-5 w-5 text-[#82520F]" />,
      btn: 'bg-[#82520F] hover:bg-[#69410B] text-[#FFFDFC]',
    },
    bronze: {
      bg: 'bg-[#FBF6EF] border-[#E8CDA9]',
      icon: <CheckCircle2 className="h-5 w-5 text-[#915C27]" />,
      btn: 'bg-[#915C27] hover:bg-[#74481E] text-[#FFFDFC]',
    },
  }[variant]

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="md">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconConfig.bg}`}>
            {iconConfig.icon}
          </div>
          <div className="space-y-2 text-xs text-[#514A41] leading-relaxed">
            <p className="text-sm font-medium text-[#29271F]">{message}</p>
            {detailsList && detailsList.length > 0 && (
              <ul className="max-h-36 overflow-y-auto rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] px-3 py-2 space-y-1 text-xs text-[#514A41]">
                {detailsList.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7] transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors shadow-xs disabled:opacity-50 ${iconConfig.btn}`}
          >
            {isSubmitting ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
