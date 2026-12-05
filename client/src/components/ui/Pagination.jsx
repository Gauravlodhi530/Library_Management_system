import { memo } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons'

function getPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
}

const Pagination = memo(function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null
  const { page, totalPages, total } = pagination
  const pages = getPages(page, totalPages)

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
      <span className="text-sand-300 text-[11px] tabular-nums">
        Page <span className="text-cream-100 font-semibold">{page}</span> of{' '}
        <span className="text-cream-100 font-semibold">{totalPages}</span>
        {total != null && (
          <> &mdash; <span className="text-cream-100 font-semibold">{total}</span> records</>
        )}
      </span>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="p-1 min-h-[30px] min-w-[30px] rounded-md text-sand-300 hover:text-cream-100 hover:bg-cream-100/10
            disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center justify-center"
          aria-label="Previous page"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5" />
        </button>

        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`ellipsis-${i}`} className="px-1 text-sand-400 text-xs select-none">…</span>
          ) : (
            <button
              type="button"
              key={p}
              onClick={() => onPageChange(p)}
              className={`w-7.5 h-7.5 rounded-md text-xs font-medium tabular-nums transition-all cursor-pointer ${
                p === page
                  ? 'bg-gold-500/20 text-gold-300 border border-gold-500/45 shadow-sm shadow-gold-500/10'
                  : 'text-sand-300 hover:bg-cream-100/8 hover:text-cream-100'
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1 min-h-[30px] min-w-[30px] rounded-md text-sand-300 hover:text-cream-100 hover:bg-cream-100/10
            disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center justify-center"
          aria-label="Next page"
        >
          <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
})

export default Pagination
