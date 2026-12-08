import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'

const userId = '09c2b871-3f65-4e6e-9b97-6d99e850abda'
const applicationId = '66ae1085-d10a-4694-9c3f-59ca32b6fd1c'
const env = { NODE_ENV: 'test', SERVER_PORT: 4000, CLIENT_URL: 'http://localhost:5173', COOKIE_SAME_SITE: 'lax', RESUME_MAX_FILE_SIZE: 8 * 1024 * 1024 }
const jwtSecret = 'a-test-secret-with-more-than-32-characters'

function createTestClient() {
  const records = new Map()
  const prisma = {
    $queryRaw: async () => [{ ok: 1 }],
    user: {
      create: async () => ({ id: userId, email: 'test@example.com', profile: { fullName: 'Test User' } }),
      findUnique: async () => ({ id: userId, email: 'test@example.com', profile: { fullName: 'Test User' } }),
    },
    jobApplication: {
      create: async ({ data }) => {
        const application = { id: applicationId, ...data, createdAt: new Date(), updatedAt: new Date() }
        records.set(application.id, application)
        return application
      },
      findMany: async ({ where }) => [...records.values()].filter((item) => item.userId === where.userId && (!where.status || item.status === where.status)),
      count: async ({ where }) => [...records.values()].filter((item) => item.userId === where.userId && (!where.status || item.status === where.status)).length,
      findFirst: async ({ where }) => {
        const item = records.get(where.id)
        return item?.userId === where.userId ? item : null
      },
      updateMany: async ({ where, data }) => {
        const item = records.get(where.id)
        if (item?.userId !== where.userId) return { count: 0 }
        Object.assign(item, data)
        return { count: 1 }
      },
      deleteMany: async ({ where }) => {
        const item = records.get(where.id)
        if (item?.userId !== where.userId) return { count: 0 }
        records.delete(where.id)
        return { count: 1 }
      },
    },
  }
  const app = createApp({ prisma, env, jwtSecret, resumeStorage: { save() {}, read() {}, remove() {} } })
  return { agent: request.agent(app) }
}

async function login(agent) {
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/auth/register').set('x-csrf-token', csrf).send({ name: 'Test User', email: 'test@example.com', password: 'StrongPassword123' }).expect(201)
}

test('applications are validated, persisted, mutable, and always scoped to the authenticated owner', async () => {
  const { agent } = createTestClient()
  await agent.get('/api/v1/applications').expect(401)
  await login(agent)

  let csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/applications').set('x-csrf-token', csrf).send({ company: 'Example Co', title: 'Engineer', jobUrl: 'javascript:alert(1)' }).expect(400)
  csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  const created = await agent.post('/api/v1/applications').set('x-csrf-token', csrf).send({ company: 'Example Co', title: 'Engineer', jobUrl: 'https://example.com/jobs/42', status: 'APPLIED', notes: 'Applied through the company site.' }).expect(201)
  const id = created.body.data.application.id
  assert.equal(created.body.data.application.userId, userId)

  const list = await agent.get('/api/v1/applications?status=APPLIED').expect(200)
  assert.equal(list.body.data.pagination.total, 1)
  csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  const updated = await agent.patch(`/api/v1/applications/${id}`).set('x-csrf-token', csrf).send({ status: 'INTERVIEW', interviewAt: '2026-12-15T00:00:00.000Z' }).expect(200)
  assert.equal(updated.body.data.application.status, 'INTERVIEW')
  await agent.get(`/api/v1/applications/${id}`).expect(200)
  await agent.get('/api/v1/applications/not-owned').expect(400)
  csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.delete(`/api/v1/applications/${id}`).set('x-csrf-token', csrf).send({}).expect(200)
  await agent.get(`/api/v1/applications/${id}`).expect(404)
})
