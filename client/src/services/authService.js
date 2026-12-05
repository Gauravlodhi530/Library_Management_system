import api from './api'

export const getSession = () => api.get('/auth/session')
export const login = (credentials) => api.post('/admin/login', credentials)
export const logout = () => api.post('/admin/logout')
export const getProfile = () => api.get('/admin/me')
export const setupAdmin = (data) => api.post('/admin/setup', data)

export const studentLogin = (credentials) => api.post('/students/login', credentials)
export const studentLogout = () => api.post('/students/logout')
export const studentRegister = (data) => api.post('/students/register', data)

