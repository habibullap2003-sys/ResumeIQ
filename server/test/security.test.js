import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

const env = { NODE_ENV: 'test', SERVER_PORT: 4000, CLIENT_URL: 'http://localhost:5173', COOKIE_SAME_SITE: 'lax' }
const jwtSecret = 'a-test-secret-with-more-than-32-characters'

function createTestApp() {
  return createApp({
    prisma: {}, env, jwtSecret,
    resumeStorage: { save() {}, read() {}, remove() {} },
  })
}

test('CORS only reflects allowed origins and credentialed requests', async () => {
  const app = createTestApp()
  const allowed = await request(app).get('/api/v1/auth/csrf').set('Origin', 'http://localhost:5173').expect(200)
  assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173')
  assert.equal(allowed.headers['access-control-allow-credentials'], 'true')
  await request(app).get('/api/v1/auth/csrf').set('Origin', 'https://attacker.example').expect(403)
})

test('CSRF tokens are required for unsafe routes', async () => {
  const agent = request.agent(createTestApp())
  await agent.post('/api/v1/auth/logout').send({}).expect(403)
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/auth/logout').set('x-csrf-token', 'wrong-token').send({}).expect(403)
  await agent.post('/api/v1/auth/logout').set('x-csrf-token', csrf).send({}).expect(200)
})

test('auth endpoint rate limit rejects requests beyond the configured allowance', async () => {
  const app = createTestApp()
  let last
  for (let index = 0; index < 13; index += 1) last = await request(app).get('/api/v1/auth/csrf')
  assert.equal(last.status, 429)
})
