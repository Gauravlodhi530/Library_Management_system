import api from './api'

export const getPlans = (params) => api.get('/plans', { params })
export const getPlanById = (id) => api.get(`/plans/${id}`)
export const createPlan = (data) => api.post('/plans', data)
export const updatePlan = (id, data) => api.patch(`/plans/${id}`, data)
export const updatePlanStatus = (id, isActive) =>
  api.patch(`/plans/${id}/status`, { isActive })
