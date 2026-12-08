import { apiRequest, csrfHeaders } from './authApi'

export async function requestResumeImprovement({ resumeId, focus }) {
  const headers = await csrfHeaders()
  const { suggestions } = await apiRequest('/ai/resume-improvement', {
    method: 'POST', headers,
    body: JSON.stringify({ resumeId, focus, consentToAiProcessing: true }),
  })
  return suggestions
}
