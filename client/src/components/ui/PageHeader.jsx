import { memo } from 'react'

const PageHeader = memo(function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="min-w-0">
        <h2 className="text-cream-50 text-lg sm:text-xl font-bold tracking-tight truncate">{title}</h2>
        {subtitle && <p className="text-sand-300 text-xs mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex flex-wrap items-center gap-1.5">{action}</div>}
    </div>
  )
})

export default PageHeader
