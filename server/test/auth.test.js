import test from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import request from 'supertest'
import { createApp } from '../src/app.js'

const env = { NODE_ENV: 'test', SERVER_PORT: 4000, CLIENT_URL: 'http://localhost:5173', COOKIE_SAME_SITE: 'lax' }
const jwtSecret = 'a-test-secret-with-more-than-32-characters'

function setup({ resumeKeys = [] } = {}) {
  const users = new Map()
  const removedStorageKeys = []
  let userIdCounter = 0
  const prisma = {
    user: {
      async create({ data }) {
        if (users.has(data.email)) throw Object.assign(new Error('unique'), { code: 'P2002' })
        userIdCounter += 1
        const user = { id: `user-${userIdCounter}`, email: data.email, passwordHash: data.passwordHash, profile: { fullName: data.profile.create.fullName } }
        users.set(user.email, user)
        return user
      },
      async findUnique({ where }) { return where.email ? users.get(where.email) ?? null : [...users.values()].find((user) => user.id === where.id) ?? null },
      async update({ where, data }) {
        const user = [...users.values()].find((item) => item.id === where.id)
        if (!user) throw Object.assign(new Error('missing'), { code: 'P2025' })
        users.delete(user.email)
        user.email = data.email
        user.profile = { fullName: data.profile.upsert.update.fullName }
        users.set(user.email, user)
        return user
      },
      async delete({ where }) {
        const user = [...users.values()].find((item) => item.id === where.id)
        if (user) users.delete(user.email)
      },
    },
    resume: { async findMany() { return resumeKeys.map((storageKey) => ({ storageKey })) } },
    userProfile: { async findUnique() { return null } },
    async $queryRaw() { return [{ '?column?': 1 }] },
  }
  const app = createApp({ prisma, env, jwtSecret, resumeStorage: { async remove(key) { removedStorageKeys.push(key) } } })
  return { agent: request.agent(app), users, removedStorageKeys }
}

async function csrf(agent) {
  const response = await agent.get('/api/v1/auth/csrf').expect(200)
  return response.body.data.csrfToken
}

test('register creates a hashed-password account, cookie session, and requires CSRF protection', async () => {
  const { agent, users } = setup()
  await agent.post('/api/v1/auth/register').send({ name: 'Taylor Example', email: 'taylor@example.com', password: 'StrongPassword123' }).expect(403)
  const token = await csrf(agent)
  const response = await agent.post('/api/v1/auth/register').set('x-csrf-token', token).send({ name: 'Taylor Example', email: 'TAYLOR@example.com', password: 'StrongPassword123' }).expect(201)
  assert.equal(response.body.data.user.email, 'taylor@example.com')
  assert.equal(await bcrypt.compare('StrongPassword123', users.get('taylor@example.com').passwordHash), true)
  assert.notEqual(users.get('taylor@example.com').passwordHash, 'StrongPassword123')
  await agent.get('/api/v1/auth/me').expect(200)
})

test('login rejects invalid credentials and logout clears an authenticated session', async () => {
  const { agent } = setup()
  let token = await csrf(agent)
  await agent.post('/api/v1/auth/register').set('x-csrf-token', token).send({ name: 'Taylor Example', email: 'taylor@example.com', password: 'StrongPassword123' }).expect(201)
  await agent.post('/api/v1/auth/login').set('x-csrf-token', token).send({ email: 'taylor@example.com', password: 'wrong' }).expect(401)
  token = await csrf(agent)
  const login = await agent.post('/api/v1/auth/login').set('x-csrf-token', token).send({ email: 'taylor@example.com', password: 'StrongPassword123' }).expect(200)
  assert.equal(login.body.data.user.email, 'taylor@example.com')
  token = await csrf(agent)
  await agent.post('/api/v1/auth/logout').set('x-csrf-token', token).send({}).expect(200)
  await agent.get('/api/v1/auth/me').expect(401)
})

test('health endpoint reports database readiness without returning internals', async () => {
  const { agent } = setup()
  const healthy = await agent.get('/health').expect(200)
  assert.deepEqual(healthy.body.data, { status: 'ok', database: 'connected' })
})

test('profile data is authenticated, validated, and scoped to the session user', async () => {
  const { agent, removedStorageKeys } = setup({ resumeKeys: ['opaque-resume-key.pdf'] })
  await agent.get('/api/v1/profile').expect(401)
  let token = await csrf(agent)
  await agent.post('/api/v1/auth/register').set('x-csrf-token', token).send({ name: 'Taylor Example', email: 'taylor@example.com', password: 'StrongPassword123' }).expect(201)
  token = await csrf(agent)
  const updated = await agent.patch('/api/v1/profile').set('x-csrf-token', token).send({ name: 'Taylor Updated', email: 'updated@example.com' }).expect(200)
  assert.deepEqual(updated.body.data.profile, { name: 'Taylor Updated', email: 'updated@example.com' })
  await agent.get('/api/v1/profile').expect(200)
  token = await csrf(agent)
  await agent.delete('/api/v1/profile').set('x-csrf-token', token).send({ password: 'StrongPassword123' }).expect(200)
  assert.deepEqual(removedStorageKeys, ['opaque-resume-key.pdf'])
  await agent.get('/api/v1/auth/me').expect(401)
})
