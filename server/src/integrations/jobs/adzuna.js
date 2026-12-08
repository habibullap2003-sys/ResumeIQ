export class JobProviderConfigurationError extends Error {
  constructor() {
    super('Live job search requires ADZUNA_APP_ID and ADZUNA_APP_KEY, and JOB_PROVIDER=adzuna.')
    this.code = 'JOB_PROVIDER_NOT_CONFIGURED'
  }
}

export class JobProviderRequestError extends Error {
  constructor(message = 'The live job provider could not complete the search.') {
    super(message)
    this.code = 'JOB_PROVIDER_UNAVAILABLE'
  }
}

function adzunaUrl(country) {
  const domain = ({ us: 'www.adzuna.com', gb: 'www.adzuna.co.uk', au: 'www.adzuna.com.au', ca: 'www.adzuna.ca', in: 'www.adzuna.in' })[country] ?? 'www.adzuna.com'
  return `https://${domain}`
}

function normalizeJob(record, country) {
  if (!record?.id || !record.title || !record.company?.display_name || !record.redirect_url) return null
  let originalUrl
  try {
    originalUrl = new URL(record.redirect_url)
    if (!['http:', 'https:'].includes(originalUrl.protocol)) return null
  } catch {
    return null
  }
  const publishedAt = record.created ? new Date(record.created) : null
  if (publishedAt && Number.isNaN(publishedAt.getTime())) return null
  return {
    id: String(record.id),
    title: record.title,
    company: record.company.display_name,
    location: record.location?.display_name ?? null,
    description: record.description ?? null,
    originalUrl: originalUrl.href,
    sourceUrl: adzunaUrl(country),
    salaryMin: Number.isFinite(record.salary_min) ? record.salary_min : null,
    salaryMax: Number.isFinite(record.salary_max) ? record.salary_max : null,
    jobType: record.contract_type ?? (record.contract_time ?? null),
    publishedAt: publishedAt?.toISOString() ?? null,
    source: 'Adzuna',
  }
}

export class AdzunaJobProvider {
  constructor({ appId, appKey, country = 'us', fetchImpl = fetch, ttlMs = 5 * 60 * 1000, now = Date.now }) {
    this.appId = appId
    this.appKey = appKey
    this.country = country
    this.fetchImpl = fetchImpl
    this.ttlMs = ttlMs
    this.now = now
    this.cache = new Map()
    this.jobsById = new Map()
  }

  async search({ query, location, page, pageSize, sort, maxDaysOld, salaryMin, salaryMax, fullTime, partTime, contract }) {
    if (!this.appId || !this.appKey) throw new JobProviderConfigurationError()
    const normalizedPage = Math.max(1, Math.min(100, page))
    const params = new URLSearchParams({
      app_id: this.appId,
      app_key: this.appKey,
      what: query,
      results_per_page: String(pageSize),
      'content-type': 'application/json',
    })
    if (location) params.set('where', location)
    if (sort) params.set('sort_by', sort)
    if (maxDaysOld) params.set('max_days_old', String(maxDaysOld))
    if (salaryMin !== undefined) params.set('salary_min', String(salaryMin))
    if (salaryMax !== undefined) params.set('salary_max', String(salaryMax))
    if (fullTime) params.set('full_time', '1')
    if (partTime) params.set('part_time', '1')
    if (contract) params.set('contract', '1')

    const key = `${this.country}:${normalizedPage}:${params.toString().replace(/&?app_(id|key)=[^&]*/g, '')}`
    const cached = this.cache.get(key)
    if (cached && cached.expiresAt > this.now()) return { ...cached.value, cached: true }

    const url = `https://api.adzuna.com/v1/api/jobs/${this.country}/search/${normalizedPage}?${params}`
    let response
    try {
      response = await this.fetchImpl(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
    } catch (error) {
      if (error.name === 'TimeoutError' || error.name === 'AbortError') throw new JobProviderRequestError('The live job search timed out. Try again in a moment.')
      throw new JobProviderRequestError()
    }
    if (!response.ok) throw new JobProviderRequestError(`Adzuna returned HTTP ${response.status}.`)
    let payload
    try { payload = await response.json() } catch { throw new JobProviderRequestError('Adzuna returned an invalid response.') }
    if (!Array.isArray(payload.results)) throw new JobProviderRequestError('Adzuna returned an unexpected response format.')

    const jobs = payload.results.map((record) => normalizeJob(record, this.country)).filter(Boolean)
    const fetchedAt = new Date(this.now()).toISOString()
    const result = {
      items: jobs,
      total: Number.isFinite(payload.count) ? payload.count : jobs.length,
      page: normalizedPage,
      pageSize,
      source: 'Adzuna',
      attribution: { label: 'Jobs by Adzuna', href: adzunaUrl(this.country) },
      fetchedAt,
      cached: false,
    }
    for (const job of jobs) this.jobsById.set(job.id, { job, expiresAt: this.now() + this.ttlMs })
    if (this.jobsById.size > 2000) {
      for (const [id, value] of this.jobsById) {
        if (value.expiresAt <= this.now() || this.jobsById.size > 1500) this.jobsById.delete(id)
      }
    }
    if (this.cache.size >= 100) this.cache.delete(this.cache.keys().next().value)
    this.cache.set(key, { value: result, expiresAt: this.now() + this.ttlMs })
    return result
  }

  getCachedJob(id) {
    const cached = this.jobsById.get(String(id))
    if (!cached || cached.expiresAt <= this.now()) {
      this.jobsById.delete(String(id))
      return null
    }
    return cached.job
  }
}

export function createJobProvider(env) {
  if (env.JOB_PROVIDER !== 'adzuna') return null
  return new AdzunaJobProvider({ appId: env.ADZUNA_APP_ID, appKey: env.ADZUNA_APP_KEY, country: env.ADZUNA_COUNTRY })
}
