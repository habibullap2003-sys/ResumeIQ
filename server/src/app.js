import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import { createAuthRouter } from './routes/auth.js'
import { createCookieOptions, createRequireAuth, CSRF_COOKIE, requireCsrf, SESSION_COOKIE } from './middleware/security.js'
import { z } from 'zod'
import multer from 'multer'
import bcrypt from 'bcryptjs'
import { createResumeRouter } from './routes/resumes.js'
import { createAnalysisRouter } from './routes/analysis.js'
import { createApplicationsRouter } from './routes/applications.js'
import { createJobsRouter } from './routes/jobs.js'
import { createAIRouter } from './routes/ai.js'
import { createResumeStorage } from './services/resumes/storage.js'

const profileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
}).strict()
const deleteAccountSchema = z.object({ password: z.string().min(1).max(128) }).strict()

export function createApp({ prisma, env, jwtSecret, resumeStorage, jobProvider, aiProvider }) {
  const app = express()
  const allowedOrigins = env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
  const requireAuth = createRequireAuth({ jwtSecret })
  app.disable('x-powered-by')
  app.set('trust proxy', env.TRUST_PROXY_HOPS ?? 0)
  app.use(helmet())
  app.use(cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
      return callback(new Error('Origin is not allowed by CORS.'))
    },
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())
  app.use((req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    const origin = req.get('origin')
    if (origin && !allowedOrigins.includes(origin)) {
      return res.status(403).json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } })
    }
    if (!origin && env.NODE_ENV === 'production') {
      return res.status(403).json({ error: { code: 'ORIGIN_REQUIRED', message: 'A same-origin request is required.' } })
    }
    return next()
  })

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      return res.json({ data: { status: 'ok', database: 'connected' } })
    } catch {
      return res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Database is unavailable.' } })
    }
  })

  app.use('/api/v1', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }))
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false })
  app.use('/api/v1/auth', authLimiter, createAuthRouter({ prisma, env, jwtSecret }))
  const storage = resumeStorage ?? createResumeStorage({ ...env, RESUME_STORAGE_DIR: env.RESUME_STORAGE_DIR ?? './storage/resumes' })
  app.use('/api/v1/resumes', createResumeRouter({ prisma, storage, env: { RESUME_MAX_FILE_SIZE: 8 * 1024 * 1024, ...env }, jwtSecret }))
  app.use('/api/v1/analysis', createAnalysisRouter({ prisma, jwtSecret }))
  app.use('/api/v1/applications', createApplicationsRouter({ prisma, jwtSecret }))
  app.use('/api/v1/jobs', rateLimit({ windowMs: 60 * 1000, limit: 40, standardHeaders: 'draft-8', legacyHeaders: false }), createJobsRouter({ prisma, jwtSecret, provider: jobProvider }))
  app.use('/api/v1/ai', rateLimit({ windowMs: 10 * 60 * 1000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false }), createAIRouter({ prisma, jwtSecret, provider: aiProvider }))
  app.get('/api/v1/dashboard', requireAuth, async (req, res, next) => {
    const userId = req.auth.userId
    try {
      const [resumeCount, analysisCount, scoreStats, savedJobCount, applicationCount, interviewCount, recentAnalyses] = await Promise.all([
        prisma.resume.count({ where: { userId } }),
        prisma.analysis.count({ where: { userId } }),
        prisma.analysis.aggregate({ where: { userId }, _avg: { score: true }, _max: { score: true } }),
        prisma.savedJob.count({ where: { userId } }),
        prisma.jobApplication.count({ where: { userId } }),
        prisma.jobApplication.count({ where: { userId, status: 'INTERVIEW' } }),
        prisma.analysis.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 4, include: { resume: { select: { name: true } } } }),
      ])
      return res.json({ data: {
        resumes: resumeCount,
        analyses: { total: analysisCount, averageScore: scoreStats._avg.score === null ? null : Math.round(scoreStats._avg.score), bestScore: scoreStats._max.score },
        savedJobs: savedJobCount,
        applications: { total: applicationCount, interviews: interviewCount },
        recentActivity: recentAnalyses.map((item) => ({ id: item.id, type: 'analysis', title: 'Resume analyzed', name: item.resume?.name ?? 'Resume', score: item.score, createdAt: item.createdAt })),
      } })
    } catch (error) {
      return next(error)
    }
  })
  app.get('/api/v1/profile', requireAuth, async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.auth.userId }, include: { profile: true } })
      if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Profile not found.' } })
      return res.json({ data: { profile: { name: user.profile?.fullName ?? '', email: user.email } } })
    } catch (error) {
      return next(error)
    }
  })
  app.patch('/api/v1/profile', requireAuth, requireCsrf, async (req, res, next) => {
    const parsed = profileSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the submitted fields.', fields: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) } })
    try {
      const user = await prisma.user.update({
        where: { id: req.auth.userId },
        data: {
          email: parsed.data.email,
          ...(parsed.data.email === (await prisma.user.findUnique({ where: { id: req.auth.userId } }))?.email ? {} : { emailVerifiedAt: null }),
          profile: { upsert: { create: { fullName: parsed.data.name }, update: { fullName: parsed.data.name } } },
        },
        include: { profile: true },
      })
      return res.json({ data: { profile: { name: user.profile?.fullName ?? '', email: user.email } } })
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ error: { code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' } })
      return next(error)
    }
  })
  app.delete('/api/v1/profile', requireAuth, requireCsrf, async (req, res, next) => {
    const parsed = deleteAccountSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Confirm account deletion with your current password.' } })
    try {
      const user = await prisma.user.findUnique({ where: { id: req.auth.userId } })
      if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
        return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Current password is incorrect.' } })
      }
      const resumes = await prisma.resume.findMany({ where: { userId: req.auth.userId }, select: { storageKey: true } })
      await Promise.all(resumes.filter((resume) => resume.storageKey).map((resume) => storage.remove(resume.storageKey)))
      await prisma.user.delete({ where: { id: req.auth.userId } })
      const cookieOptions = createCookieOptions(env)
      res.clearCookie(SESSION_COOKIE, cookieOptions)
      res.clearCookie(CSRF_COOKIE, { ...cookieOptions, httpOnly: false })
      return res.json({ data: { deleted: true } })
    } catch (error) {
      return next(error)
    }
  })

  app.use((_req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found.' } }))
  app.use((error, _req, res, _next) => {
    if (res.headersSent) return
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE'
      return res.status(tooLarge ? 413 : 400).json({ error: { code: error.code, message: tooLarge ? 'Resume must be within the configured file size limit.' : 'Resume upload contains too many or invalid fields.' } })
    }
    if (error.message === 'Origin is not allowed by CORS.') return res.status(403).json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } })
    console.error('Unhandled API error:', error)
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' } })
  })
  return app
}
