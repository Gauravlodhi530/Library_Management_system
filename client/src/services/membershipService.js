import api from './api'

export const getMemberships = (params) => api.get('/memberships', { params })
export const getMembershipById = (id) => api.get(`/memberships/${id}`)
export const createMembership = (data) => api.post('/memberships', data)
export const activateMembership = (id, data) =>
  api.post(`/memberships/${id}/activate`, data)
export const deleteMembership = (id) => api.delete(`/memberships/${id}`)
export const getStudentMembershipHistory = (studentId) =>
  api.get(`/memberships/student/${studentId}/history`)
