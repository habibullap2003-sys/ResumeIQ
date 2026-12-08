import { randomBytes, timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'

export const SESSION_COOKIE = 'resumeiq_session'
export const CSRF_COOKIE = 'resumeiq_csrf'

export function createCookieOptions(env) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAME_SITE ?? (env.NODE_ENV === 'production' ? 'none' : 'lax'),
    path: '/',
  }
}

export function issueCsrfToken(res, env) {
  const token = randomBytes(32).toString('hex')
  res.cookie(CSRF_COOKIE, token, {
    ...createCookieOptions(env),
    httpOnly: false,
    maxAge: 60 * 60 * 1000,
  })
  return token
}

export function requireCsrf(req, res, next) {
  const cookie = req.cookies[CSRF_COOKIE]
  const header = req.get('x-csrf-token')
  if (!cookie || !header || cookie.length !== header.length || !timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
    return res.status(403).json({ error: { code: 'CSRF_INVALID', message: 'A valid CSRF token is required.' } })
  }
  return next()
}

export function createRequireAuth({ jwtSecret }) {
  return function requireAuth(req, res, next) {
    const token = req.cookies[SESSION_COOKIE]
    if (!token) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } })
    try {
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'], issuer: 'resumeiq-api', audience: 'resumeiq-client' })
      if (typeof payload !== 'object' || typeof payload.sub !== 'string') throw new Error('Invalid subject')
      req.auth = { userId: payload.sub }
      return next()
    } catch {
      return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } })
    }
  }
}
