import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { loginSchema, registerSchema } from '../validators/auth.js'
import { createCookieOptions, createRequireAuth, CSRF_COOKIE, issueCsrfToken, requireCsrf, SESSION_COOKIE } from '../middleware/security.js'

function invalid(res, error) {
  return res.status(400).json({
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Check the submitted fields and try again.',
      fields: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    },
  })
}

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.profile?.fullName ?? '' }
}

function setSession(res, user, env, jwtSecret) {
  const token = jwt.sign({}, jwtSecret, { algorithm: 'HS256', subject: user.id, expiresIn: '7d', issuer: 'resumeiq-api', audience: 'resumeiq-client' })
  res.cookie(SESSION_COOKIE, token, { ...createCookieOptions(env), maxAge: 7 * 24 * 60 * 60 * 1000 })
}

export function createAuthRouter({ prisma, env, jwtSecret }) {
  const router = Router()
  const requireAuth = createRequireAuth({ jwtSecret })

  router.get('/csrf', (_req, res) => {
    res.set('Cache-Control', 'no-store')
    return res.json({ data: { csrfToken: issueCsrfToken(res, env) } })
  })

  router.post('/register', requireCsrf, async (req, res, next) => {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) return invalid(res, parsed.error)
    try {
      const passwordHash = await bcrypt.hash(parsed.data.password, 12)
      const user = await prisma.user.create({
        data: {
          email: parsed.data.email,
          passwordHash,
          profile: { create: { fullName: parsed.data.name } },
          preference: { create: { preferences: {} } },
        },
        include: { profile: true },
      })
      setSession(res, user, env, jwtSecret)
      return res.status(201).json({ data: { user: publicUser(user) } })
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ error: { code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' } })
      return next(error)
    }
  })

  router.post('/login', requireCsrf, async (req, res, next) => {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) return invalid(res, parsed.error)
    try {
      const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, include: { profile: true } })
      if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
        return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } })
      }
      setSession(res, user, env, jwtSecret)
      return res.json({ data: { user: publicUser(user) } })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.auth.userId }, include: { profile: true } })
      if (!user) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } })
      return res.json({ data: { user: publicUser(user) } })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/logout', requireCsrf, (_req, res) => {
    const options = createCookieOptions(env)
    res.clearCookie(SESSION_COOKIE, options)
    res.clearCookie(CSRF_COOKIE, { ...options, httpOnly: false })
    return res.json({ data: { loggedOut: true } })
  })

  return router
}
