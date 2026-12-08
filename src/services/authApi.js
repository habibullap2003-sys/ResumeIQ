export const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '')
export const authApiEnabled = Boolean(apiBase)

export async function apiRequest(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    credentials: 'include',
    headers: { ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error?.message || `Request failed (${response.status}).`)
  return result.data
}

export async function csrfHeaders() {
  const { csrfToken } = await apiRequest('/auth/csrf')
  return { 'X-CSRF-Token': csrfToken }
}

export async function registerWithApi({ name, email, password }) {
  const headers = await csrfHeaders()
  return apiRequest('/auth/register', { method: 'POST', headers, body: JSON.stringify({ name, email, password }) })
}

export async function loginWithApi({ email, password }) {
  const headers = await csrfHeaders()
  return apiRequest('/auth/login', { method: 'POST', headers, body: JSON.stringify({ email, password }) })
}

export async function getApiSession() {
  return apiRequest('/auth/me')
}

export async function logoutFromApi() {
  const headers = await csrfHeaders()
  return apiRequest('/auth/logout', { method: 'POST', headers, body: '{}' })
}

export async function updateProfileWithApi(profile) {
  const headers = await csrfHeaders()
  return apiRequest('/profile', { method: 'PATCH', headers, body: JSON.stringify(profile) })
}

export async function deleteProfileWithApi(password) {
  const headers = await csrfHeaders()
  return apiRequest('/profile', { method: 'DELETE', headers, body: JSON.stringify({ password }) })
}
