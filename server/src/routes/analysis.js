import { Router } from 'express'
import { z } from 'zod'
import { createRequireAuth, requireCsrf } from '../middleware/security.js'
import { requireUuidParam } from '../middleware/params.js'
import { scoreResume } from '../services/analysis/scoring.js'

const createSchema = z.object({
  resumeId: z.string().uuid(),
  jobDescription: z.string().trim().min(40).max(10000),
}).strict()

function toReport(analysis) {
  const feedback = analysis.feedback ?? {}
  const categories = analysis.scoreBreakdown ?? feedback.categories ?? []
  const category = (name) => categories.find((item) => item.name === name)
  const experience = category('Experience relevance')
  const education = category('Education and qualifications')
  return {
    id: analysis.id,
    resumeId: analysis.resumeId,
    createdAt: analysis.createdAt,
    fileName: analysis.resume?.name ?? 'Resume',
    score: analysis.score,
    ...feedback,
    categories,
    experienceRelevance: experience?.max ? Math.round(100 * experience.score / experience.max) : 0,
    educationRelevance: education?.max ? Math.round(100 * education.score / education.max) : 0,
    disclaimer: feedback.disclaimer ?? 'ResumeIQ estimated compatibility score. Not an employer ATS score or hiring prediction.',
  }
}

export function createAnalysisRouter({ prisma, jwtSecret }) {
  const router = Router()
  const requireAuth = createRequireAuth({ jwtSecret })

  router.post('/', requireAuth, requireCsrf, async (req, res, next) => {
    const parsed = createSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a resume and a job description of at least 40 characters.', fields: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) } })
    try {
      const resume = await prisma.resume.findFirst({
        where: { id: parsed.data.resumeId, userId: req.auth.userId },
        include: { versions: { orderBy: { version: 'desc' }, take: 1 } },
      })
      if (!resume?.versions[0]?.extractedText) return res.status(404).json({ error: { code: 'RESUME_NOT_FOUND', message: 'Resume not found.' } })
      const result = scoreResume({
        resumeText: resume.versions[0].extractedText,
        resumeContent: resume.versions[0].content ?? {},
        jobDescription: parsed.data.jobDescription,
      })
      const analysis = await prisma.$transaction((tx) => tx.analysis.create({
        data: {
          userId: req.auth.userId,
          resumeId: resume.id,
          jobDescription: parsed.data.jobDescription,
          score: result.score,
          scoreBreakdown: result.scoreBreakdown,
          feedback: result.feedback,
          provider: 'deterministic',
          skills: { create: result.skills },
        },
        include: { resume: { select: { id: true, name: true } } },
      }))
      return res.status(201).json({ data: { analysis: toReport(analysis) } })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/', requireAuth, async (req, res, next) => {
    const pagination = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) }).safeParse(req.query)
    if (!pagination.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid pagination values.' } })
    const { page, limit } = pagination.data
    try {
      const where = { userId: req.auth.userId }
      const [items, total] = await Promise.all([
        prisma.analysis.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit, include: { resume: { select: { name: true } } } }),
        prisma.analysis.count({ where }),
      ])
      return res.json({ data: { items: items.map(toReport), pagination: { page, limit, total, pages: Math.ceil(total / limit) } } })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/:id', requireAuth, requireUuidParam, async (req, res, next) => {
    try {
      const analysis = await prisma.analysis.findFirst({ where: { id: req.params.id, userId: req.auth.userId }, include: { resume: { select: { name: true } } } })
      if (!analysis) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Analysis not found.' } })
      return res.json({ data: { analysis: toReport(analysis) } })
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/:id', requireAuth, requireCsrf, requireUuidParam, async (req, res, next) => {
    try {
      const result = await prisma.analysis.deleteMany({ where: { id: req.params.id, userId: req.auth.userId } })
      if (result.count === 0) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Analysis not found.' } })
      return res.json({ data: { deleted: true } })
    } catch (error) {
      return next(error)
    }
  })
  return router
}
