import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export class LocalResumeStorage {
  constructor(rootDirectory) {
    this.rootDirectory = path.resolve(rootDirectory)
  }

  async save(buffer, extension) {
    await mkdir(this.rootDirectory, { recursive: true, mode: 0o700 })
    const storageKey = `${randomUUID()}${extension}`
    await writeFile(this.resolve(storageKey), buffer, { flag: 'wx', mode: 0o600 })
    return storageKey
  }

  async read(storageKey) {
    return readFile(this.resolve(storageKey))
  }

  async remove(storageKey) {
    return rm(this.resolve(storageKey), { force: true })
  }

  resolve(storageKey) {
    if (!/^[a-f0-9-]{36}\.(pdf|docx)$/i.test(storageKey)) {
      throw new Error('Invalid resume storage key.')
    }
    const resolved = path.resolve(this.rootDirectory, storageKey)
    if (!resolved.startsWith(`${this.rootDirectory}${path.sep}`)) throw new Error('Invalid resume storage path.')
    return resolved
  }
}

export class S3ResumeStorage {
  constructor({ bucket, region, endpoint }) {
    this.bucket = bucket
    this.client = new S3Client({ region, ...(endpoint ? { endpoint, forcePathStyle: true } : {}) })
  }

  async save(buffer, extension, mimeType = 'application/octet-stream') {
    const storageKey = `resumes/${randomUUID()}${extension}`
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      Body: buffer,
      ContentType: mimeType,
      ServerSideEncryption: 'AES256',
    }))
    return storageKey
  }

  async read(storageKey) {
    this.validateKey(storageKey)
    const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: storageKey }))
    return Buffer.from(await result.Body.transformToByteArray())
  }

  async remove(storageKey) {
    this.validateKey(storageKey)
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: storageKey }))
  }

  validateKey(storageKey) {
    if (!/^resumes\/[a-f0-9-]{36}\.(pdf|docx)$/i.test(storageKey)) throw new Error('Invalid resume storage key.')
  }
}

export function createResumeStorage(env) {
  if (env.STORAGE_PROVIDER === 's3') {
    if (!env.S3_BUCKET || !env.AWS_REGION) throw new Error('S3 storage requires S3_BUCKET and AWS_REGION.')
    return new S3ResumeStorage({ bucket: env.S3_BUCKET, region: env.AWS_REGION, endpoint: env.S3_ENDPOINT })
  }
  return new LocalResumeStorage(env.RESUME_STORAGE_DIR)
}
