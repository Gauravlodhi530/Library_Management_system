import { memo } from 'react'
import Button from './Button'

const EmptyState = memo(function EmptyState({
  Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-11 px-3 text-center gap-2.5 ${className}`}>
      {Icon && (
        <div className="w-10 h-10 rounded-xl bg-forest-850/90 border border-sand-300/18 flex items-center justify-center">
          <Icon className="w-5 h-5 text-gold-400" />
        </div>
      )}
      <div className="space-y-0.5 max-w-xs">
        <p className="text-cream-100 text-[13px] font-semibold">{title}</p>
        {description && <p className="text-sand-300 text-[11px] leading-relaxed">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-0.5">
          {actionLabel}
        </Button>
      )}
    </div>
  )
})

export default EmptyState
