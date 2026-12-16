import { memo } from 'react'

const Table = memo(function Table({ children, className = '' }) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full text-[13px]">{children}</table>
    </div>
  )
})

export default Table
