import { memo } from 'react'

const FilterPills = memo(function FilterPills({ options, value, onChange }) {
  return (
    <div className="inline-flex flex-wrap gap-0.5 p-0.5 rounded-lg bg-forest-900/75 border border-sand-300/15 max-w-full overflow-x-auto">
      {options.map((opt) => {
        const val = typeof opt === 'string' ? opt : opt.value
        const label =
          typeof opt === 'string'
            ? opt === ''
              ? 'All'
              : opt.charAt(0).toUpperCase() + opt.slice(1)
            : opt.label
        const active = value === val

        return (
          <button
            type="button"
            key={val}
            onClick={() => onChange(val)}
            className={`px-3 py-1 min-h-[30px] rounded-md text-xs font-medium transition-all duration-150 cursor-pointer ${
              active
                ? 'bg-gold-500/20 text-gold-300 border border-gold-500/40 shadow-sm shadow-gold-500/10'
                : 'text-sand-300 hover:text-cream-100 hover:bg-cream-100/[0.06] border border-transparent'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
})

export default FilterPills
