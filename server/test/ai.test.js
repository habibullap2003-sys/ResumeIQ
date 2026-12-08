import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { GeminiProvider, OpenAIProvider } from '../src/integrations/ai/providers.js'

const userId = '09c2b871-3f65-4e6e-9b97-6d99e850abda'
const resumeId = '2d7db759-c0c1-4dd5-9ca5-f7aa2a8c8157'
const env = { NODE_ENV: 'test', SERVER_PORT: 4000, CLIENT_URL: 'http://localhost:5173', COOKIE_SAME_SITE: 'lax', RESUME_MAX_FILE_SIZE: 8 * 1024 * 1024 }
const jwtSecret = 'a-test-secret-with-more-than-32-characters'
const validOutput = { suggestions: [{ section: 'experience', originalText: 'Built a React dashboard.', suggestedText: 'Built the React dashboard.', evidenceQuote: 'Built a React dashboard.', rationale: 'Uses a concise wording change without adding candidate facts.' }] }

function setup(provider) {
  const prisma = {
    $queryRaw: async () => [{ ok: 1 }],
    user: {
      create: async () => ({ id: userId, email: 'ai@example.com', profile: { fullName: 'AI User' } }),
      findUnique: async () => ({ id: userId, email: 'ai@example.com', profile: { fullName: 'AI User' } }),
    },
    resume: {
      findFirst: async ({ where }) => where.id === resumeId && where.userId === userId ? { versions: [{ extractedText: 'Alex Example\nExperience\nBuilt a React dashboard.' }] } : null,
    },
  }
  return request.agent(createApp({ prisma, env, jwtSecret, aiProvider: provider, resumeStorage: { save() {}, read() {}, remove() {} } }))
}

async function authenticate(agent) {
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/auth/register').set('x-csrf-token', csrf).send({ name: 'AI User', email: 'ai@example.com', password: 'StrongPassword123' }).expect(201)
}

test('AI improvement requires explicit consent and cites text owned by the current user', async () => {
  let calls = 0
  const provider = { generate: async () => { calls += 1; return validOutput } }
  const agent = setup(provider)
  await authenticate(agent)
  let csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/ai/resume-improvement').set('x-csrf-token', csrf).send({ resumeId, focus: 'experience' }).expect(400)
  assert.equal(calls, 0)
  csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  const response = await agent.post('/api/v1/ai/resume-improvement').set('x-csrf-token', csrf).send({ resumeId, focus: 'experience', consentToAiProcessing: true }).expect(200)
  assert.equal(calls, 1)
  assert.equal(response.body.data.applied, false)
  assert.equal(response.body.data.suggestions[0].suggestedText, validOutput.suggestions[0].suggestedText)
  assert.equal(response.body.data.suggestions[0].rationale, 'Review this wording change and keep it only if it accurately reflects your experience.')
})

test('AI improvement rejects unsupported evidence and provider setup is reported honestly', async () => {
  const agent = setup({ generate: async () => ({ suggestions: [{ ...validOutput.suggestions[0], evidenceQuote: 'Managed 20 people.' }] }) })
  await authenticate(agent)
  let csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/ai/resume-improvement').set('x-csrf-token', csrf).send({ resumeId, focus: 'experience', consentToAiProcessing: true }).expect(502)
  const unconfigured = setup(null)
  await authenticate(unconfigured)
  csrf = (await unconfigured.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await unconfigured.post('/api/v1/ai/resume-improvement').set('x-csrf-token', csrf).send({ resumeId, focus: 'experience', consentToAiProcessing: true }).expect(503)
})

test('AI improvement rejects changed or reordered factual wording even when it uses existing resume words', async () => {
  const provider = { generate: async () => ({ suggestions: [{
    ...validOutput.suggestions[0],
    originalText: 'Built a React dashboard.',
    suggestedText: 'Built a dashboard using React.',
  }] }) }
  const agent = setup(provider)
  await authenticate(agent)
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/ai/resume-improvement').set('x-csrf-token', csrf)
    .send({ resumeId, focus: 'experience', consentToAiProcessing: true }).expect(502)
})

test('AI improvement discards provider rationale that could contain ungrounded candidate claims', async () => {
  const provider = { generate: async () => ({ suggestions: [{
    ...validOutput.suggestions[0],
    rationale: 'This increased revenue by 80%.',
  }] }) }
  const agent = setup(provider)
  await authenticate(agent)
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  const response = await agent.post('/api/v1/ai/resume-improvement').set('x-csrf-token', csrf)
    .send({ resumeId, focus: 'experience', consentToAiProcessing: true }).expect(200)
  assert.doesNotMatch(response.text, /increased revenue|80%/i)
})

test('OpenAI and Gemini adapters validate provider JSON responses with injected transports', async () => {
  const openai = new OpenAIProvider({ apiKey: 'server-secret', model: 'test-model', fetchImpl: async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.equal(options.headers.Authorization, 'Bearer server-secret')
    return { ok: true, json: async () => ({ output_text: JSON.stringify(validOutput) }) }
  } })
  assert.deepEqual(await openai.generate({ schemaName: 'test', jsonSchema: {}, system: 'system', prompt: 'prompt' }), validOutput)

  const gemini = new GeminiProvider({ apiKey: 'server-secret', model: 'test-model', fetchImpl: async (url, options) => {
    assert.match(url, /generativelanguage\.googleapis\.com/)
    assert.equal(new URL(url).searchParams.has('key'), false)
    assert.equal(options.headers['x-goog-api-key'], 'server-secret')
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(validOutput) }] } }] }) }
  } })
  assert.deepEqual(await gemini.generate({ jsonSchema: {}, system: 'system', prompt: 'prompt' }), validOutput)
})
