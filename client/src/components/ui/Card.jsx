import { memo } from 'react'

const Card = memo(function Card({
  children,
  className = '',
  elevated = false,
  cream = false,
  hover = false,
  ...props
}) {
  const surface = cream ? 'glass-cream' : elevated ? 'glass-elevated' : 'glass'
  const hoverCls = hover
    ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-500/30 hover:shadow-[0_14px_34px_rgba(4,14,10,0.55)]'
    : ''

  return (
    <div className={`${surface} ${hoverCls} rounded-xl p-4 ${className}`} {...props}>
      {children}
    </div>
  )
})

export default Card
