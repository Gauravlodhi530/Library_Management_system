import api from './api'

export const getPayments = (params) => api.get('/payments', { params })
export const getPaymentById = (id) => api.get(`/payments/${id}`)
export const createManualPayment = (data) => api.post('/payments/manual', data)
export const createOnlineOrder = (data) => api.post('/payments/online/create-order', data)
export const verifyOnlinePayment = (data) => api.post('/payments/online/verify', data)
