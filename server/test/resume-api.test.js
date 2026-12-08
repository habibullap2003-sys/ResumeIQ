import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import JSZip from 'jszip'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { LocalResumeStorage } from '../src/services/resumes/storage.js'

const userId = '09c2b871-3f65-4e6e-9b97-6d99e850abda'
const resumeId = '2d7db759-c0c1-4dd5-9ca5-f7aa2a8c8157'
const analysisId = '52b7ffea-fdc5-44ef-9a3d-1f302b414afe'
const env = { NODE_ENV: 'test', SERVER_PORT: 4000, CLIENT_URL: 'http://localhost:5173', COOKIE_SAME_SITE: 'lax', RESUME_MAX_FILE_SIZE: 8 * 1024 * 1024 }
const jwtSecret = 'a-test-secret-with-more-than-32-characters'

async function makeDocx() {
  const zip = new JSZip()
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
  zip.file('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Alex Example</w:t></w:r></w:p><w:p><w:r><w:t>alex@example.com</w:t></w:r></w:p><w:p><w:r><w:t>Skills</w:t></w:r></w:p><w:p><w:r><w:t>React, TypeScript, Testing, SQL</w:t></w:r></w:p><w:p><w:r><w:t>Experience</w:t></w:r></w:p><w:p><w:r><w:t>Built a React application and improved delivery by 25%.</w:t></w:r></w:p><w:p><w:r><w:t>Education</w:t></w:r></w:p><w:p><w:r><w:t>Bachelor degree</w:t></w:r></w:p><w:sectPr/></w:body></w:document>')
  return zip.generateAsync({ type: 'nodebuffer' })
}

function setup(storage) {
  let resumeRecord
  let analysisRecord
  const prisma = {
    $queryRaw: async () => [{ ok: 1 }],
    user: {
      create: async () => ({ id: userId, email: 'alex@example.com', passwordHash: '$2b$10$invalid', profile: { fullName: 'Alex Example' } }),
      findUnique: async () => ({ id: userId, email: 'alex@example.com', passwordHash: '$2b$10$invalid', profile: { fullName: 'Alex Example' } }),
    },
    $transaction: async (callback) => callback({
      resume: { create: async ({ data }) => {
        resumeRecord = { id: resumeId, ...data, versions: [{ id: 'f4987c44-4217-4a1a-a44a-f2e40a482845', ...data.versions.create, createdAt: new Date() }], createdAt: new Date(), updatedAt: new Date() }
        return resumeRecord
      } },
      analysis: { create: async ({ data }) => {
        analysisRecord = { id: analysisId, ...data, createdAt: new Date(), resume: { name: resumeRecord.name } }
        return analysisRecord
      } },
    }),
    resume: {
      findFirst: async ({ where, include, select }) => {
        if (!resumeRecord || where.id !== resumeRecord.id || where.userId !== userId) return null
        if (select) return { originalName: resumeRecord.originalName, mimeType: resumeRecord.mimeType, storageKey: resumeRecord.storageKey }
        return { ...resumeRecord, ...(include ? { versions: resumeRecord.versions } : {}) }
      },
      findMany: async () => resumeRecord ? [resumeRecord] : [],
      count: async () => resumeRecord ? 1 : 0,
      delete: async () => { resumeRecord = null },
    },
    resumeVersion: { findMany: async () => resumeRecord?.versions ?? [] },
    analysis: {
      findMany: async () => analysisRecord ? [analysisRecord] : [],
      count: async () => analysisRecord ? 1 : 0,
      findFirst: async ({ where }) => where.id === analysisId && where.userId === userId ? analysisRecord : null,
      deleteMany: async ({ where }) => {
        if (where.id !== analysisId || where.userId !== userId) return { count: 0 }
        analysisRecord = null
        return { count: 1 }
      },
    },
  }
  return { agent: request.agent(createApp({ prisma, env, jwtSecret, resumeStorage: storage })), prisma }
}

async function authenticate(agent) {
  const csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
  await agent.post('/api/v1/auth/register').set('x-csrf-token', csrf).send({ name: 'Alex Example', email: 'alex@example.com', password: 'StrongPassword123' }).expect(201)
}

test('resume upload enforces consent, parses DOCX, scopes reads to the user, and deletes file data', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'resumeiq-api-'))
  try {
    const storage = new LocalResumeStorage(directory)
    const { agent } = setup(storage)
    await authenticate(agent)
    const file = await makeDocx()
    let csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
    await agent.post('/api/v1/resumes').set('x-csrf-token', csrf).attach('file', file, 'alex.docx').expect(400)
    csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
    const uploaded = await agent.post('/api/v1/resumes').set('x-csrf-token', csrf).field('consentToStore', 'true').attach('file', file, 'alex.docx').expect(201)
    assert.equal(uploaded.body.data.resume.id, resumeId)
    assert.equal(uploaded.body.data.resume.latestVersion.content.email, 'alex@example.com')
    await agent.get(`/api/v1/resumes/${resumeId}`).expect(200)
    await agent.get('/api/v1/resumes/3d7db759-c0c1-4dd5-9ca5-f7aa2a8c8157').expect(404)

    csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
    const analysis = await agent.post('/api/v1/analysis').set('x-csrf-token', csrf).send({ resumeId, jobDescription: 'React TypeScript Testing SQL role. Bachelor degree preferred. Build a product and improve applications.' }).expect(201)
    assert.equal(analysis.body.data.analysis.score, analysis.body.data.analysis.categories.reduce((sum, category) => sum + category.score, 0))
    assert.equal(analysis.body.data.analysis.fileName, 'alex')
    await agent.get('/api/v1/analysis').expect(200)
    await agent.get(`/api/v1/analysis/${analysisId}`).expect(200)
    assert.equal((await readdir(directory)).length, 1)

    csrf = (await agent.get('/api/v1/auth/csrf').expect(200)).body.data.csrfToken
    await agent.delete(`/api/v1/resumes/${resumeId}`).set('x-csrf-token', csrf).send({}).expect(200)
    assert.deepEqual(await readdir(directory), [])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
