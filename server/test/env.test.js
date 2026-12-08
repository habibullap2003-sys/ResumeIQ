import test from 'node:test'
import assert from 'node:assert/strict'
import { readEnv } from '../src/config/env.js'

const base = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://resumeiq:password@localhost:5432/resumeiq',
  JWT_SECRET: 'x'.repeat(40),
}

test('environment config validates development defaults and trusted proxy hop count', () => {
  const env = readEnv(base)
  assert.equal(env.TRUST_PROXY_HOPS, 0)
  assert.equal(env.CLIENT_URL, 'http://localhost:5173')
})

test('production rejects insecure or malformed frontend origins and S3 endpoints', () => {
  assert.throws(() => readEnv({ ...base, NODE_ENV: 'production' }), /CLIENT_URL/)
  assert.throws(() => readEnv({ ...base, NODE_ENV: 'production', CLIENT_URL: 'https://example.com/path' }), /CLIENT_URL/)
  assert.throws(() => readEnv({ ...base, NODE_ENV: 'production', CLIENT_URL: 'https://example.com', STORAGE_PROVIDER: 's3', S3_BUCKET: 'bucket', AWS_REGION: 'us-east-1', S3_ENDPOINT: 'http://storage.local' }), /S3_ENDPOINT/)
})

test('job provider country must have an explicit supported attribution domain', () => {
  assert.throws(() => readEnv({ ...base, ADZUNA_COUNTRY: 'fr' }))
})
