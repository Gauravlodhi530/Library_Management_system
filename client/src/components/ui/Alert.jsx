import { memo } from 'react'
import { AlertIcon, CheckIcon, InfoIcon, WarningIcon, CloseIcon } from './Icons'

// Strictly Emerald Velvet palette
const cfg = {
  error: {
    bar: 'bg-gold-400',
    wrap: 'bg-forest-850/90 border-gold-500/45 text-cream-100',
    Icon: AlertIcon,
    iconCls: 'text-gold-300',
  },
  success: {
    bar: 'bg-gold-500',
    wrap: 'bg-gold-500/12 border-gold-500/35 text-gold-200',
    Icon: CheckIcon,
    iconCls: 'text-gold-400',
  },
  info: {
    bar: 'bg-emerald-500',
    wrap: 'bg-emerald-700/35 border-sand-300/20 text-cream-100',
    Icon: InfoIcon,
    iconCls: 'text-sand-200',
  },
  warning: {
    bar: 'bg-sand-300',
    wrap: 'bg-sand-300/10 border-sand-300/30 text-cream-100',
    Icon: WarningIcon,
    iconCls: 'text-gold-300',
  },
}

const Alert = memo(function Alert({ type = 'info', message, onDismiss, className = '' }) {
  if (!message) return null
  const { bar, wrap, Icon, iconCls } = cfg[type] ?? cfg.info

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-xs sm:text-[13px] border
        overflow-hidden relative ${wrap} ${className}`}
    >
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${bar}`} />
      <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${iconCls}`} />
      <span className="flex-1 leading-snug">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-auto text-sand-300 hover:text-cream-100 transition-colors shrink-0 mt-0.5 p-0.5 rounded cursor-pointer"
          aria-label="Dismiss"
        >
          <CloseIcon className="w-3 h-3" />
        </button>
      )}
    </div>
  )
})

export default Alert
