import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { ToastContext } from './contextInstances'
import { CheckIcon, AlertIcon, InfoIcon, WarningIcon, CloseIcon } from '../components/ui/Icons'

// Strictly Emerald Velvet palette (Emerald, Forest Green, Cream, Warm Sand, Gold)
const cfg = {
  success: {
    wrap: 'border-gold-500/45 bg-forest-850/95',
    bar: 'bg-gold-500',
    text: 'text-cream-100',
    Icon: CheckIcon,
    iconCls: 'text-gold-400',
  },
  error: {
    wrap: 'border-sand-300/40 bg-forest-850/95',
    bar: 'bg-cream-100',
    text: 'text-cream-50',
    Icon: AlertIcon,
    iconCls: 'text-gold-300',
  },
  info: {
    wrap: 'border-emerald-600/50 bg-forest-850/95',
    bar: 'bg-emerald-500',
    text: 'text-cream-100',
    Icon: InfoIcon,
    iconCls: 'text-sand-200',
  },
  warning: {
    wrap: 'border-gold-400/40 bg-forest-850/95',
    bar: 'bg-gold-300',
    text: 'text-cream-100',
    Icon: WarningIcon,
    iconCls: 'text-gold-300',
  },
}

const ToastItem = memo(function ToastItem({ toast, onRemove }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), toast.duration ?? 4000)
    return () => clearTimeout(timer)
  }, [toast.id, toast.duration, onRemove])

  const { wrap, bar, text, Icon, iconCls } = cfg[toast.type] ?? cfg.info

  return (
    <div
      role="status"
      className={`relative overflow-hidden flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border glass-elevated
        animate-slide-up min-w-60 max-w-xs shadow-xl ${wrap}`}
    >
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${bar}`} />
      <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${iconCls}`} />
      <p className={`text-xs flex-1 font-medium leading-snug ${text}`}>{toast.message}</p>
      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        className="text-sand-300 hover:text-cream-100 transition-colors shrink-0 mt-0.5 p-0.5 rounded cursor-pointer"
        aria-label="Dismiss notification"
      >
        <CloseIcon className="w-3 h-3" />
      </button>
    </div>
  )
})

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id))
  }, [])

  const toast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-4), { id, message, type, duration }])
  }, [])

  const success = useCallback((msg, dur) => toast(msg, 'success', dur), [toast])
  const error = useCallback((msg, dur) => toast(msg, 'error', dur), [toast])
  const info = useCallback((msg, dur) => toast(msg, 'info', dur), [toast])
  const warning = useCallback((msg, dur) => toast(msg, 'warning', dur), [toast])
  const contextValue = useMemo(
    () => ({ toast, success, error, info, warning }),
    [toast, success, error, info, warning]
  )

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onRemove={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
