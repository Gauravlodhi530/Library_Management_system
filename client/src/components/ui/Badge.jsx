import { memo } from 'react'

// Strictly Emerald Velvet palette
const variants = {
  active:     'bg-gold-500/15 text-gold-200 border border-gold-500/40',
  inactive:   'bg-forest-800/80 text-sand-300 border border-sand-300/20',
  pending:    'bg-sand-300/15 text-cream-100 border border-sand-300/35',
  scheduled:  'bg-emerald-700/45 text-cream-100 border border-emerald-500/45',
  expired:    'bg-forest-850/80 text-sand-400 border border-sand-400/20',
  cancelled:  'bg-forest-900/90 text-sand-500 border border-sand-500/20',
  paid:       'bg-gold-500/15 text-gold-200 border border-gold-500/40',
  failed:     'bg-forest-800/85 text-sand-300 border border-sand-300/25',
  refunded:   'bg-sand-300/15 text-cream-100 border border-sand-300/30',
  cash:       'bg-gold-500/12 text-gold-200 border border-gold-500/35',
  manual_upi: 'bg-emerald-700/45 text-cream-100 border border-emerald-500/40',
  online:     'bg-cream-100/12 text-cream-100 border border-cream-100/25',
}

const Badge = memo(function Badge({ status, label, className = '' }) {
  const style = variants[status] || 'bg-forest-800/70 text-sand-200 border border-sand-300/20'
  const text  = label ?? status?.replace(/_/g, ' ')

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize whitespace-nowrap ${style} ${className}`}
    >
      {text}
    </span>
  )
})

export default Badge
