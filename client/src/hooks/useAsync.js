import { useState, useCallback } from 'react'

/**
 * Lightweight hook to track async operation state.
 * Returns { execute, loading, error, data, reset }
 */
export function useAsync(asyncFn) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  const execute = useCallback(
    async (...args) => {
      setLoading(true)
      setError(null)
      try {
        const result = await asyncFn(...args)
        setData(result)
        return result
      } catch (err) {
        setError(err.message)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [asyncFn]
  )

  const reset = () => { setError(null); setData(null) }

  return { execute, loading, error, data, reset }
}
