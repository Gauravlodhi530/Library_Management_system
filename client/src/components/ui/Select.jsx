import { memo, useId } from 'react'
import { AlertIcon } from './Icons'

const Select = memo(function Select({
  label,
  error,
  id,
  className = '',
  containerClass = '',
  children,
  ...props
}) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className={`flex flex-col gap-1 ${containerClass}`}>
      {label && (
        <label htmlFor={selectId} className="text-[10px] font-semibold text-sand-300 uppercase tracking-wider">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full bg-forest-900/80 border ${
          error ? 'border-gold-400/75' : 'border-sand-300/20'
        } rounded-lg px-3 py-2 min-h-[36px] text-cream-100 text-[13px] appearance-none cursor-pointer
        focus:outline-none focus:border-gold-500/75 focus:ring-2 focus:ring-gold-500/15
        transition-all duration-150 ${className}`}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23D9CDBA' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 10px center',
          paddingRight: '30px',
        }}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p className="text-[11px] text-gold-300 flex items-center gap-1">
          <AlertIcon className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
})

export default Select
