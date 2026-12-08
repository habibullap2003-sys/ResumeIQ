import { Router } from 'express'
import { z } from 'zod'
import { createRequireAuth, requireCsrf } from '../middleware/security.js'
import { requireUuidParam } from '../middleware/params.js'

const statuses = ['INTERESTED', 'SAVED', 'APPLIED', 'ASSESSMENT', 'INTERVIEW', 'SHORTLISTED', 'OFFER', 'REJECTED', 'WITHDRAWN']
const applicationFields = {
  company: z.string().trim().min(1).max(240),
  title: z.string().trim().min(1).max(240),
  jobUrl: z.string().trim().url().max(2000).nullable().optional().refine((value) => {
    if (!value) return true
    try { return ['http:', 'https:'].includes(new URL(value).protocol) } catch { return false }
  }, 'Job links must use HTTP or HTTPS.'),
  location: z.string().trim().max(240).nullable().optional(),
  status: z.enum(statuses).optional(),
  appliedAt: z.coerce.date().nullable().optional(),
  interviewAt: z.coerce.date().nullable().optional(),
  followUpAt: z.coerce.date().nullable().optional(),
  notes: z.string().max(10000).nullable().optional(),
}
const createSchema = z.object({ ...applicationFields, company: applicationFields.company, title: applicationFields.title }).strict()
const updateSchema = z.object(applicationFields).partial().strict().refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update.')

function validationError(res, issues) {
  return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the submitted application fields.', fields: issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) } })
}

export function createApplicationsRouter({ prisma, jwtSecret }) {
  const router = Router()
  const requireAuth = createRequireAuth({ jwtSecret })

  router.post('/', requireAuth, requireCsrf, async (req, res, next) => {
    const parsed = createSchema.safeParse(req.body)
    if (!parsed.success) return validationError(res, parsed.error.issues)
    try {
      const application = await prisma.jobApplication.create({ data: { ...parsed.data, userId: req.auth.userId } })
      return res.status(201).json({ data: { application } })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/', requireAuth, async (req, res, next) => {
    const querySchema = z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(20),
      status: z.enum(statuses).optional(),
      q: z.string().trim().max(120).optional(),
    })
    const parsed = querySchema.safeParse(req.query)
    if (!parsed.success) return validationError(res, parsed.error.issues)
    const { page, limit, status, q } = parsed.data
    const where = {
      userId: req.auth.userId,
      ...(status ? { status } : {}),
      ...(q ? { OR: [{ company: { contains: q, mode: 'insensitive' } }, { title: { contains: q, mode: 'insensitive' } }] } : {}),
    }
    try {
      const [items, total] = await Promise.all([
        prisma.jobApplication.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
        prisma.jobApplication.count({ where }),
      ])
      return res.json({ data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/:id', requireAuth, requireUuidParam, async (req, res, next) => {
    try {
      const application = await prisma.jobApplication.findFirst({ where: { id: req.params.id, userId: req.auth.userId } })
      if (!application) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Application not found.' } })
      return res.json({ data: { application } })
    } catch (error) {
      return next(error)
    }
  })

  router.patch('/:id', requireAuth, requireCsrf, requireUuidParam, async (req, res, next) => {
    const parsed = updateSchema.safeParse(req.body)
    if (!parsed.success) return validationError(res, parsed.error.issues)
    try {
      const result = await prisma.jobApplication.updateMany({ where: { id: req.params.id, userId: req.auth.userId }, data: parsed.data })
      if (!result.count) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Application not found.' } })
      const application = await prisma.jobApplication.findFirst({ where: { id: req.params.id, userId: req.auth.userId } })
      return res.json({ data: { application } })
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/:id', requireAuth, requireCsrf, requireUuidParam, async (req, res, next) => {
    try {
      const result = await prisma.jobApplication.deleteMany({ where: { id: req.params.id, userId: req.auth.userId } })
      if (!result.count) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Application not found.' } })
      return res.json({ data: { deleted: true } })
    } catch (error) {
      return next(error)
    }
  })
  return router
}
