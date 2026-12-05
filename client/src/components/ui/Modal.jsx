import { useEffect, memo } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './Icons'

const Modal = memo(function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}) {
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-3"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-forest-950/80 backdrop-blur-md" />

      {/* Panel */}
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[92dvh] sm:max-h-[90dvh] flex flex-col glass-elevated
          rounded-t-xl sm:rounded-xl
          shadow-2xl shadow-forest-950/80 animate-scale-in border border-sand-300/20`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-3 border-b border-sand-300/15 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-cream-50 gold-accent-left">{title}</h2>
            {subtitle && <p className="text-[11px] text-sand-300 mt-0.5 pl-3">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-sand-300 hover:text-cream-100 transition-colors p-1 rounded-md
              hover:bg-cream-100/10 group shrink-0 cursor-pointer"
          >
            <CloseIcon className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 flex-1 min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  )
})

export default Modal
