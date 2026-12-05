import { useState, useEffect, useCallback, useRef } from 'react'
import { AuthContext } from './contextInstances'
import {
  getSession,
  logout as apiLogout,
  studentLogout,
} from '../services/authService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  // Tracks whether login() was called so the initial session fetch
  // doesn't overwrite the user state that login() already set.
  const loginCalledRef = useRef(false)

  const fetchSession = useCallback(async () => {
    try {
      const { data } = await getSession()
      setUser(data.data)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getSession()
      .then(({ data }) => {
        if (!cancelled && !loginCalledRef.current) setUser(data.data)
      })
      .catch(() => {
        if (!cancelled && !loginCalledRef.current) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setLoading(false)
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback((userData) => {
    loginCalledRef.current = true
    setUser(userData)
  }, [])

  const updateUser = useCallback((userData) => {
    setUser((prev) => (prev ? { ...prev, ...userData } : userData))
  }, [])

  const role = user?.role ?? null

  const logout = useCallback(async () => {
    try {
      if (role === 'student') {
        await studentLogout()
      } else {
        await apiLogout()
      }
    } catch {
      // best effort
    } finally {
      setUser(null)
    }
  }, [role])

  const admin = role === 'admin' ? user : null
  const student = role === 'student' ? user : null

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        student,
        role,
        loading,
        login,
        logout,
        updateUser,
        refetch: fetchSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
