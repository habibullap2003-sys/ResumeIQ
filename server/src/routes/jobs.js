import { Router } from 'express'
import { z } from 'zod'
import { createRequireAuth, requireCsrf } from '../middleware/security.js'
import { requireUuidParam } from '../middleware/params.js'
import { JobProviderConfigurationError, JobProviderRequestError } from '../integrations/jobs/adzuna.js'

const searchSchema = z.object({
  q: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(['relevance', 'date', 'salary_min', 'salary_max']).optional(),
  maxDaysOld: z.coerce.number().int().min(1).max(30).optional(),
  salaryMin: z.coerce.number().min(0).optional(),
  salaryMax: z.coerce.number().min(0).optional(),
  fullTime: z.enum(['true', 'false']).optional(),
  partTime: z.enum(['true', 'false']).optional(),
  contract: z.enum(['true', 'false']).optional(),
}).strict().refine((value) => value.salaryMin === undefined || value.salaryMax === undefined || value.salaryMin <= value.salaryMax, { path: ['salaryMax'], message: 'Maximum salary must be greater than or equal to minimum salary.' })

function normalizedJobData(job, provider) {
  return {
    provider,
    providerJobId: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    description: job.description,
    originalUrl: job.originalUrl,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    jobType: job.jobType,
    publishedAt: job.publishedAt ? new Date(job.publishedAt) : null,
    rawData: job,
    fetchedAt: new Date(),
  }
}

export function createJobsRouter({ prisma, jwtSecret, provider }) {
  const router = Router()
  const requireAuth = createRequireAuth({ jwtSecret })

  router.get('/', requireAuth, async (req, res, next) => {
    const parsed = searchSchema.safeParse(req.query)
    if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the job search filters.', fields: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) } })
    if (!provider) return res.status(503).json({ error: { code: 'JOB_PROVIDER_NOT_CONFIGURED', message: 'Live job search is not configured. Set JOB_PROVIDER and provider credentials on the server.' } })
    try {
      const filters = parsed.data
      const result = await provider.search({
        query: filters.q,
        location: filters.location,
        page: filters.page,
        pageSize: filters.pageSize,
        sort: filters.sort,
        maxDaysOld: filters.maxDaysOld,
        salaryMin: filters.salaryMin,
        salaryMax: filters.salaryMax,
        fullTime: filters.fullTime === 'true',
        partTime: filters.partTime === 'true',
        contract: filters.contract === 'true',
      })
      if (result.items.length) {
        await prisma.$transaction(result.items.map((job) => {
          const data = normalizedJobData(job, 'adzuna')
          return prisma.job.upsert({
            where: { provider_providerJobId: { provider: 'adzuna', providerJobId: job.id } },
            create: data,
            update: data,
          })
        }))
      }
      return res.json({ data: result })
    } catch (error) {
      if (error instanceof JobProviderConfigurationError) return res.status(503).json({ error: { code: error.code, message: error.message } })
      if (error instanceof JobProviderRequestError) return res.status(502).json({ error: { code: error.code, message: error.message } })
      return next(error)
    }
  })

  router.get('/saved', requireAuth, async (req, res, next) => {
    try {
      const items = await prisma.savedJob.findMany({ where: { userId: req.auth.userId }, orderBy: { createdAt: 'desc' }, include: { job: true } })
      return res.json({ data: { items } })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/saved', requireAuth, requireCsrf, async (req, res, next) => {
    const parsed = z.object({ providerJobId: z.string().min(1).max(255) }).strict().safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a provider job ID returned from a live search.' } })
    if (!provider) return res.status(503).json({ error: { code: 'JOB_PROVIDER_NOT_CONFIGURED', message: 'Live job saving is unavailable until the job provider is configured.' } })
    const liveJob = provider.getCachedJob(parsed.data.providerJobId)
    if (!liveJob) return res.status(409).json({ error: { code: 'JOB_SEARCH_REQUIRED', message: 'Search for this job again before saving it. The cached provider result has expired.' } })
    try {
      const result = await prisma.$transaction(async (tx) => {
        const job = await tx.job.upsert({
          where: { provider_providerJobId: { provider: 'adzuna', providerJobId: liveJob.id } },
          create: normalizedJobData(liveJob, 'adzuna'),
          update: normalizedJobData(liveJob, 'adzuna'),
        })
        const savedJob = await tx.savedJob.upsert({
          where: { userId_jobId: { userId: req.auth.userId, jobId: job.id } },
          create: { userId: req.auth.userId, jobId: job.id },
          update: {},
          include: { job: true },
        })
        return savedJob
      })
      return res.status(201).json({ data: { savedJob: result } })
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/saved/:id', requireAuth, requireCsrf, requireUuidParam, async (req, res, next) => {
    try {
      const result = await prisma.savedJob.deleteMany({ where: { id: req.params.id, userId: req.auth.userId } })
      if (!result.count) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Saved job not found.' } })
      return res.json({ data: { deleted: true } })
    } catch (error) {
      return next(error)
    }
  })
  return router
}
