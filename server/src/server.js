import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { readEnv } from './config/env.js'
import { createApp } from './app.js'
import { createResumeStorage } from './services/resumes/storage.js'
import { createJobProvider } from './integrations/jobs/adzuna.js'
import { createAIProvider } from './integrations/ai/providers.js'

const env = readEnv()
const prisma = globalThis.resumeIqPrisma ?? new PrismaClient()
globalThis.resumeIqPrisma = prisma
const resumeStorage = createResumeStorage(env)
const jobProvider = createJobProvider(env)
const aiProvider = createAIProvider(env)
const app = createApp({ prisma, env, jwtSecret: env.JWT_SECRET, resumeStorage, jobProvider, aiProvider })
export { app }
export default app

if (!process.env.VERCEL) {
  const server = app.listen(env.SERVER_PORT, () => {
    console.log(`ResumeIQ API listening on port ${env.SERVER_PORT}`)
  })

  let shuttingDown = false
  async function shutdown(signal) {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`Received ${signal}; closing server.`)
    server.close(async () => {
      await prisma.$disconnect()
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 10_000).unref()
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}
