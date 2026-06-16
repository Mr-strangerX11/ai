import axios from 'axios'

const BASE = '/api'

export const api = axios.create({ baseURL: BASE })

// Chat
export const sendMessage = (message: string, sessionId: string, userName = 'User') =>
  api.post('/chat/', { message, session_id: sessionId, user_name: userName })

export const clearSession = (sessionId: string) =>
  api.delete(`/chat/session/${sessionId}`)

// Voice
export const speechToText = (blob: Blob) => {
  const form = new FormData()
  form.append('audio', blob, 'recording.wav')
  return api.post('/voice/stt', form)
}

export const textToSpeech = (text: string, lang = 'ne') => {
  const form = new FormData()
  form.append('text', text)
  form.append('lang', lang)
  return api.post('/voice/tts', form, { responseType: 'blob' })
}

export const voiceTurn = (blob: Blob, sessionId: string, userName = 'User') => {
  const form = new FormData()
  form.append('audio', blob, 'recording.wav')
  form.append('session_id', sessionId)
  form.append('user_name', userName)
  return api.post('/voice/speak', form, { responseType: 'blob' })
}

// Memory
export const getMemory = () => api.get('/memory/')
export const addMemory = (data: { category: string; key: string; value: string }) =>
  api.post('/memory/', data)
export const deleteMemory = (id: number) => api.delete(`/memory/${id}`)
export const searchMemory = (q: string) => api.get('/memory/search', { params: { q } })

// CRM
export const getCustomers = () => api.get('/crm/customers')
export const addCustomer = (data: object) => api.post('/crm/customers', data)
export const updateCustomer = (id: number, data: object) => api.patch(`/crm/customers/${id}`, data)
export const deleteCustomer = (id: number) => api.delete(`/crm/customers/${id}`)

// Accounting
export const getTransactions = () => api.get('/accounting/transactions')
export const addTransaction = (data: object) => api.post('/accounting/transactions', data)
export const getProfitLoss = () => api.get('/accounting/profit-loss')

// Invoices
export const getInvoices = () => api.get('/invoices/')
export const createInvoice = (data: object) => api.post('/invoices/', data)
export const markInvoicePaid = (id: number) => api.patch(`/invoices/${id}/paid`)

// Tasks
export const getTasks = () => api.get('/tasks/')
export const createTask = (data: object) => api.post('/tasks/', data)
export const updateTask = (id: number, data: object) => api.patch(`/tasks/${id}`, data)
export const deleteTask = (id: number) => api.delete(`/tasks/${id}`)

// Agents
export const runAgentTask = (command: string) =>
  api.post('/agents/run', { command })

// Dashboard
export const getDashboardStats = () => api.get('/dashboard/stats')

// WebSocket helper
export const wsUrl = (path: string) =>
  `ws://localhost:8000${path}`
