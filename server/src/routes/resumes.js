import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { createRequireAuth, requireCsrf } from '../middleware/security.js'
import { requireUuidParam } from '../middleware/params.js'
import { detectResumeFormat, extractResume } from '../services/resumes/parser.js'

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

function cleanFilename(name) {
  return [...name].filter((character) => character.charCodeAt(0) >= 0x20).join('').slice(0, 255) || 'resume'
}

function publicResume(resume, includeContent = false) {
  const version = resume.versions?.[0]
  return {
    id: resume.id,
    name: resume.name,
    originalName: resume.originalName,
    mimeType: resume.mimeType,
    fileSize: resume.fileSize,
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt,
    latestVersion: version ? {
      id: version.id,
      version: version.version,
      createdAt: version.createdAt,
      ...(includeContent ? { extractedText: version.extractedText, content: version.content } : {}),
    } : null,
  }
}

export function createResumeRouter({ prisma, storage, env, jwtSecret }) {
  const router = Router()
  const requireAuth = createRequireAuth({ jwtSecret })
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.RESUME_MAX_FILE_SIZE, files: 1, fields: 4 } })

  router.post('/', requireAuth, requireCsrf, upload.single('file'), async (req, res, next) => {
    if (!req.file) return res.status(400).json({ error: { code: 'FILE_REQUIRED', message: 'Choose a PDF or DOCX resume.' } })
    if (req.body.consentToStore !== 'true') return res.status(400).json({ error: { code: 'CONSENT_REQUIRED', message: 'Confirm that ResumeIQ may store this resume before uploading it.' } })

    let storageKey
    try {
      const format = await detectResumeFormat(req.file.buffer, req.file.originalname)
      const parsed = await extractResume(req.file.buffer, format.extension)
      const originalName = cleanFilename(req.file.originalname)
      const requestedName = typeof req.body.name === 'string' ? req.body.name.trim().slice(0, 200) : ''
      storageKey = await storage.save(req.file.buffer, format.extension, format.mimeType)
      const resume = await prisma.$transaction((tx) => tx.resume.create({
        data: {
          userId: req.auth.userId,
          name: requestedName || originalName.replace(/\.(pdf|docx)$/i, '').slice(0, 200),
          originalName,
          mimeType: format.mimeType,
          storageKey,
          fileSize: req.file.size,
          consentToStore: true,
          versions: { create: { version: 1, extractedText: parsed.text, content: parsed.content } },
        },
        include: { versions: { orderBy: { version: 'desc' }, take: 1 } },
      }))
      return res.status(201).json({ data: { resume: publicResume(resume, true) } })
    } catch (error) {
      if (storageKey) await storage.remove(storageKey).catch(() => {})
      if (error.code === 'INVALID_FILE_TYPE' || error.code === 'UNSUPPORTED_FILE') {
        return res.status(415).json({ error: { code: error.code, message: error.message } })
      }
      if (error.code === 'EMPTY_DOCUMENT') return res.status(422).json({ error: { code: error.code, message: error.message } })
      if (error.code === 'DOCUMENT_TOO_LARGE') return res.status(413).json({ error: { code: error.code, message: error.message } })
      if (error.code === 'DOCUMENT_PARSE_FAILED' || error.name === 'MammothError' || error.name === 'FormatError') {
        return res.status(422).json({ error: { code: 'DOCUMENT_PARSE_FAILED', message: 'The DOCX document could not be parsed.' } })
      }
      return next(error)
    }
  })

  router.get('/', requireAuth, async (req, res) => {
    const parsed = listQuery.safeParse(req.query)
    if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid pagination values.' } })
    const { page, limit } = parsed.data
    const where = { userId: req.auth.userId }
    const [items, total] = await Promise.all([
      prisma.resume.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit, include: { versions: { orderBy: { version: 'desc' }, take: 1, select: { id: true, version: true, createdAt: true } } } }),
      prisma.resume.count({ where }),
    ])
    return res.json({ data: { items: items.map((item) => publicResume(item)), pagination: { page, limit, total, pages: Math.ceil(total / limit) } } })
  })

  router.get('/:id', requireAuth, requireUuidParam, async (req, res, next) => {
    try {
      const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.auth.userId }, include: { versions: { orderBy: { version: 'desc' }, take: 1 } } })
      if (!resume) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resume not found.' } })
      return res.json({ data: { resume: publicResume(resume, true) } })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/:id/file', requireAuth, requireUuidParam, async (req, res, next) => {
    try {
      const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.auth.userId }, select: { originalName: true, mimeType: true, storageKey: true } })
      if (!resume?.storageKey) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resume file not found.' } })
      const buffer = await storage.read(resume.storageKey)
      const filename = encodeURIComponent(resume.originalName || 'resume')
      return res.set('Content-Type', resume.mimeType).set('Content-Disposition', `attachment; filename*=UTF-8''${filename}`).set('X-Content-Type-Options', 'nosniff').send(buffer)
    } catch (error) {
      return next(error)
    }
  })

  router.get('/:id/versions', requireAuth, requireUuidParam, async (req, res, next) => {
    try {
      const ownedResume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.auth.userId }, select: { id: true } })
      if (!ownedResume) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resume not found.' } })
      const versions = await prisma.resumeVersion.findMany({ where: { resumeId: ownedResume.id }, orderBy: { version: 'desc' }, select: { id: true, version: true, createdAt: true, content: true } })
      return res.json({ data: { items: versions } })
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/:id', requireAuth, requireCsrf, requireUuidParam, async (req, res, next) => {
    try {
      const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.auth.userId }, select: { id: true, storageKey: true } })
      if (!resume) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resume not found.' } })
      if (resume.storageKey) await storage.remove(resume.storageKey)
      await prisma.resume.delete({ where: { id: resume.id } })
      return res.json({ data: { deleted: true } })
    } catch (error) {
      return next(error)
    }
  })

  return router
}
