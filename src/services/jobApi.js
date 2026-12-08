import { apiRequest, csrfHeaders } from './authApi'

export async function searchJobs(filters) {
  const params = new URLSearchParams({ q: filters.q, page: String(filters.page ?? 1), pageSize: '20' })
  for (const key of ['location', 'sort', 'maxDaysOld']) if (filters[key]) params.set(key, String(filters[key]))
  for (const key of ['fullTime', 'partTime', 'contract']) if (filters[key]) params.set(key, 'true')
  return apiRequest(`/jobs?${params}`)
}

export async function getSavedJobs() { return apiRequest('/jobs/saved') }

export async function saveJob(providerJobId) {
  const headers = await csrfHeaders()
  return apiRequest('/jobs/saved', { method: 'POST', headers, body: JSON.stringify({ providerJobId }) })
}

export async function removeSavedJob(id) {
  const headers = await csrfHeaders()
  return apiRequest(`/jobs/saved/${id}`, { method: 'DELETE', headers, body: '{}' })
}
