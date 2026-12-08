import { z } from 'zod'

const uuidSchema = z.string().uuid()

export function requireUuidParam(req, res, next) {
  if (!uuidSchema.safeParse(req.params.id).success) {
    return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Resource ID must be a valid UUID.' } })
  }
  return next()
}
