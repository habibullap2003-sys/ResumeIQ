import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

const userId = '09c2b871-3f65-4e6e-9b97-6d99e850abda'
const env = { NODE_ENV: 'test', SERVER_PORT: 4000, CLIENT_URL: 'http://localhost:5173', COOKIE_SAME_SITE: 'lax', RESUME_MAX_FILE_SIZE: 8 * 1024 * 1024 }
const jwtSecret = 'a-test-secret-with-more-than-32-characters'

test('dashboard aggregates only records for the authenticated user', async () => {
  const prisma = {
    $queryRaw: async () => [{ ok: 1 }],
    user: { create: async () => ({ id: userId, email: 'dash@example.com', profile: { fullName: 'Dashboard User' } }), findUnique: async () => ({ id: userId, email: 'dash@example.com', profile: { fullName: 'Dashboard User' } }) },
    resume: { count: async ({ where }) => { assert.equal(where.userId, userId); return 2 } },
    analysis: {
      count: async ({ where }) => { assert.equal(where.userId, userId); return 3 },
      aggregate: async ({ where }) => { assert.equal(where.userId, userId); return { _avg: { score: 71.6 }, _max: { score: 92 } } },
      findMany: async ({ where }) => { assert.equal(where.userId, userId); return [{ id: 'analysis-1', score: 92, createdAt: new Date('2026-11-01T00:00:00Z'), resume: { name: 'resume.pdf' } }] },
    },
    savedJob: { count: async ({ where }) => { assert.equal(where.userId, userId); return 1 } },
    jobApplication: { count: async ({ where }) => { assert.equal(where.userId, userId); return where.status === 'INTERVIEW' ? 1 : 4 } },
  }
  const agent = request.agent(createApp({ prisma, env, jwtSecret, resumeStorage: { save() {}, read() {}, remove() {} } }))
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/auth/register').set('x-csrf-token', csrf).send({ name: 'Dashboard User', email: 'dash@example.com', password: 'StrongPassword123' }).expect(201)
  const response = await agent.get('/api/v1/dashboard').expect(200)
  assert.deepEqual(response.body.data, {
    resumes: 2,
    analyses: { total: 3, averageScore: 72, bestScore: 92 },
    savedJobs: 1,
    applications: { total: 4, interviews: 1 },
    recentActivity: [{ id: 'analysis-1', type: 'analysis', title: 'Resume analyzed', name: 'resume.pdf', score: 92, createdAt: '2026-11-01T00:00:00.000Z' }],
  })
})
