import test from 'node:test'
import assert from 'node:assert/strict'
import { AdzunaJobProvider, JobProviderConfigurationError, JobProviderRequestError } from '../src/integrations/jobs/adzuna.js'

const samplePayload = {
  count: 1,
  results: [{
    id: 'adzuna-123',
    title: 'Frontend Engineer',
    company: { display_name: 'Example Company' },
    location: { display_name: 'London' },
    description: 'Build web products.',
    redirect_url: 'https://www.adzuna.co.uk/jobs/adzuna-123',
    salary_min: 60000,
    created: '2026-11-30T12:00:00Z',
    contract_time: 'full_time',
  }],
}

test('Adzuna adapter normalizes genuine provider records and caches search responses', async () => {
  let calls = 0
  const provider = new AdzunaJobProvider({
    appId: 'test-id', appKey: 'test-key', country: 'gb', now: () => 10_000,
    fetchImpl: async (url, options) => {
      calls += 1
      assert.match(url, /api\.adzuna\.com\/v1\/api\/jobs\/gb\/search\/1/)
      assert.equal(new URL(url).searchParams.get('what'), 'Frontend Engineer')
      assert.equal(options.headers.Accept, 'application/json')
      return { ok: true, json: async () => samplePayload }
    },
  })
  const fresh = await provider.search({ query: 'Frontend Engineer', location: 'London', page: 1, pageSize: 20 })
  const cached = await provider.search({ query: 'Frontend Engineer', location: 'London', page: 1, pageSize: 20 })
  assert.equal(calls, 1)
  assert.equal(fresh.items.length, 1)
  assert.equal(fresh.items[0].company, 'Example Company')
  assert.equal(fresh.items[0].sourceUrl, 'https://www.adzuna.co.uk')
  assert.equal(fresh.items[0].salaryMax, null)
  assert.equal(fresh.items[0].source, 'Adzuna')
  assert.equal(fresh.cached, false)
  assert.equal(cached.cached, true)
  assert.equal(provider.getCachedJob('adzuna-123').originalUrl, samplePayload.results[0].redirect_url)
  assert.equal(fresh.attribution.href, 'https://www.adzuna.co.uk')
})

test('Adzuna search cache expires and cannot be used to save an out-of-date search result', async () => {
  let now = 1000
  const provider = new AdzunaJobProvider({
    appId: 'id', appKey: 'key', country: 'us', ttlMs: 5, now: () => now,
    fetchImpl: async () => ({ ok: true, json: async () => samplePayload }),
  })
  await provider.search({ query: 'engineer', page: 1, pageSize: 20 })
  assert.ok(provider.getCachedJob('adzuna-123'))
  now += 5
  assert.equal(provider.getCachedJob('adzuna-123'), null)
})

test('Adzuna adapter fails clearly when credentials are missing and never fabricates empty results', async () => {
  const provider = new AdzunaJobProvider({ appId: '', appKey: '' })
  await assert.rejects(provider.search({ query: 'engineer', page: 1, pageSize: 20 }), JobProviderConfigurationError)
})

test('Adzuna adapter reports provider errors instead of returning fabricated listings', async () => {
  const provider = new AdzunaJobProvider({ appId: 'id', appKey: 'key', fetchImpl: async () => ({ ok: false, status: 429 }) })
  await assert.rejects(provider.search({ query: 'engineer', page: 1, pageSize: 20 }), JobProviderRequestError)
})
