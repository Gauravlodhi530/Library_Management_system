import { memo, useId } from 'react'
import { AlertIcon } from './Icons'

const Input = memo(function Input({
  label,
  error,
  icon: Icon,
  rightElement,
  id,
  className = '',
  containerClass = '',
  ...props
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className={`flex flex-col gap-1 ${containerClass}`}>
      {label && (
        <label htmlFor={inputId} className="text-[10px] font-semibold text-sand-300 uppercase tracking-wider">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <Icon className="w-3.5 h-3.5 text-sand-400" />
          </span>
        )}
        <input
          id={inputId}
          className={`w-full bg-forest-900/80 border ${
            error
              ? 'border-gold-400/75 focus:border-gold-300 focus:ring-gold-400/20'
              : 'border-sand-300/20 focus:border-gold-500/75 focus:ring-gold-500/15'
          } rounded-lg ${Icon ? 'pl-8.5' : 'pl-3'} ${rightElement ? 'pr-8.5' : 'pr-3'} py-2
          min-h-[36px] text-cream-100 placeholder-sand-500 text-[13px]
          focus:outline-none focus:ring-2 transition-all duration-150 ${className}`}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
            {rightElement}
          </span>
        )}
      </div>
      {error && (
        <p className="text-[11px] text-gold-300 flex items-center gap-1">
          <AlertIcon className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
})

export default Input
