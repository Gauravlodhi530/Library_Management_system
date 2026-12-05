import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor: surface backend error messages and notify on expired sessions
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status
    const url = err.config?.url || ''

    if (
      status === 401 &&
      !url.includes('/admin/me') &&
      !url.includes('/admin/login') &&
      !url.includes('/students/login') &&
      !url.includes('/auth/session')
    ) {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }

    const fieldErrors = err.response?.data?.errors
    let message =
      err.response?.data?.message || err.message || 'An unexpected error occurred'

    if (fieldErrors && typeof fieldErrors === 'object') {
      const firstField = Object.entries(fieldErrors).find(([, msgs]) => Array.isArray(msgs) && msgs.length > 0)
      if (firstField) {
        message = `${message}: ${firstField[0]} — ${firstField[1][0]}`
      }
    }

    const normalizedError = new Error(message)
    normalizedError.status = status
    normalizedError.fieldErrors = fieldErrors
    return Promise.reject(normalizedError)
  }
)

export default api
