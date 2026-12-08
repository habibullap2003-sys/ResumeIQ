import { apiRequest, csrfHeaders } from './authApi'

export async function uploadResumeWithApi(file, consentToStore) {
  const body = new FormData()
  body.append('file', file)
  body.append('consentToStore', String(consentToStore))
  const headers = await csrfHeaders()
  const { resume } = await apiRequest('/resumes', { method: 'POST', headers, body })
  return resume
}

export async function analyzeResumeWithApi({ resumeId, jobDescription }) {
  const headers = await csrfHeaders()
  const { analysis } = await apiRequest('/analysis', {
    method: 'POST', headers, body: JSON.stringify({ resumeId, jobDescription }),
  })
  return analysis
}

export async function getResumesWithApi(page = 1) {
  return apiRequest(`/resumes?page=${page}&limit=20`)
}

export async function getResumeCountWithApi() {
  const result = await apiRequest('/resumes?page=1&limit=1')
  return result.pagination.total
}

export async function deleteResumeWithApi(id) {
  const headers = await csrfHeaders()
  return apiRequest(`/resumes/${id}`, { method: 'DELETE', headers, body: '{}' })
}

export async function downloadResumeWithApi(id) {
  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '')}/resumes/${id}/file`, { credentials: 'include' })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || 'Unable to download this resume.')
  }
  return response.blob()
}

export async function getAnalysisWithApi(page = 1) {
  return apiRequest(`/analysis?page=${page}&limit=20`)
}

export async function getAllAnalysesWithApi() {
  const first = await apiRequest('/analysis?page=1&limit=50')
  const items = [...first.items]
  for (let page = 2; page <= first.pagination.pages; page += 1) {
    const result = await apiRequest(`/analysis?page=${page}&limit=50`)
    items.push(...result.items)
  }
  return items
}

export async function getDashboardWithApi() {
  return apiRequest('/dashboard')
}

export async function getAnalysisByIdWithApi(id) {
  const { analysis } = await apiRequest(`/analysis/${id}`)
  return analysis
}

export async function deleteAnalysisWithApi(id) {
  const headers = await csrfHeaders()
  return apiRequest(`/analysis/${id}`, { method: 'DELETE', headers, body: '{}' })
}
