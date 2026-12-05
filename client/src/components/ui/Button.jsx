import { memo } from 'react'
import Spinner from './Spinner'

// Strictly Emerald Velvet palette
const variants = {
  primary:
    'bg-gradient-to-b from-gold-400 to-gold-500 hover:from-gold-300 hover:to-gold-400 text-forest-950 font-semibold shadow-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] border border-gold-300/45',
  secondary:
    'bg-forest-850/90 hover:bg-emerald-800/75 text-cream-100 border border-sand-300/18 hover:border-gold-500/35',
  danger:
    'bg-forest-900/85 hover:bg-forest-800/90 text-sand-200 hover:text-cream-50 border border-sand-300/25 hover:border-gold-400/50',
  ghost:
    'bg-transparent hover:bg-cream-100/[0.06] text-sand-200 hover:text-cream-50 border border-transparent',
  outline:
    'bg-gold-500/8 border border-gold-500/45 text-gold-300 hover:bg-gold-500/16 hover:border-gold-400',
}

const sizes = {
  sm: 'px-2.5 py-1 min-h-[30px] text-[11px] rounded-md gap-1',
  md: 'px-3.5 py-1.5 min-h-[36px] text-xs sm:text-[13px] rounded-lg gap-1.5',
  lg: 'px-5 py-2 min-h-[38px] text-[13px] rounded-lg gap-1.5',
}

const Button = memo(function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer
        active:scale-[0.98] select-none whitespace-nowrap
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
        ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  )
})

export default Button
