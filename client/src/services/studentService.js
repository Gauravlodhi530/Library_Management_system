import api from './api'

export const getStudents = (params) => api.get('/students', { params })
export const getStudentById = (id) => api.get(`/students/${id}`)
export const createStudent = (data) => api.post('/students', data)
export const updateStudent = (id, data) => api.patch(`/students/${id}`, data)
export const updateStudentStatus = (id, status) =>
  api.patch(`/students/${id}/status`, { status })
export const archiveStudent = (id) => api.delete(`/students/${id}`)

export const getOwnProfile = () => api.get('/students/me')
export const getOwnDashboard = () => api.get('/students/me/dashboard')
export const updateOwnProfile = (data) => api.patch('/students/me/profile', data)
export const changeOwnPassword = (data) => api.patch('/students/me/password', data)
