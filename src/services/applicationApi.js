import { apiRequest, csrfHeaders } from './authApi'

export async function listApplications({ page = 1, status = '', q = '' } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: '20' })
  if (status) query.set('status', status)
  if (q.trim()) query.set('q', q.trim())
  return apiRequest(`/applications?${query}`)
}

export async function createApplication(payload) {
  const headers = await csrfHeaders()
  return apiRequest('/applications', { method: 'POST', headers, body: JSON.stringify(payload) })
}

export async function updateApplication(id, payload) {
  const headers = await csrfHeaders()
  return apiRequest(`/applications/${id}`, { method: 'PATCH', headers, body: JSON.stringify(payload) })
}

export async function deleteApplication(id) {
  const headers = await csrfHeaders()
  return apiRequest(`/applications/${id}`, { method: 'DELETE', headers, body: '{}' })
}
