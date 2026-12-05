import { memo } from 'react'

const sizes = { sm: 'h-3.5 w-3.5', md: 'h-5 w-5', lg: 'h-8 w-8' }

const Spinner = memo(function Spinner({ size = 'md', className = '' }) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-forest-700 border-t-gold-500
        ${sizes[size]} ${className}`}
    />
  )
})

export default Spinner
