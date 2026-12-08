import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SERVER_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must contain at least 32 characters'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).optional(),
  RESUME_STORAGE_DIR: z.string().default('./storage/resumes'),
  RESUME_MAX_FILE_SIZE: z.coerce.number().int().min(1024).max(25 * 1024 * 1024).default(8 * 1024 * 1024),
  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  S3_BUCKET: z.string().optional(),
  S3_ENDPOINT: z.string().url().optional(),
  AWS_REGION: z.string().optional(),
  JOB_PROVIDER: z.enum(['none', 'adzuna']).default('none'),
  ADZUNA_APP_ID: z.string().optional(),
  ADZUNA_APP_KEY: z.string().optional(),
  ADZUNA_COUNTRY: z.enum(['us', 'gb', 'au', 'ca', 'in']).default('us'),
  AI_PROVIDER: z.enum(['none', 'openai', 'gemini']).default('none'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4.1-mini'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
}).superRefine((value, context) => {
  for (const origin of value.CLIENT_URL.split(',').map((item) => item.trim()).filter(Boolean)) {
    let parsed
    try { parsed = new URL(origin) } catch {
      context.addIssue({ code: 'custom', path: ['CLIENT_URL'], message: 'CLIENT_URL must contain valid origins separated by commas.' })
      continue
    }
    if (parsed.origin !== origin || (value.NODE_ENV === 'production' && parsed.protocol !== 'https:')) {
      context.addIssue({ code: 'custom', path: ['CLIENT_URL'], message: 'Production CLIENT_URL entries must be HTTPS origins without paths or trailing slashes.' })
    }
  }
  if (value.STORAGE_PROVIDER === 's3' && !value.S3_BUCKET) context.addIssue({ code: 'custom', path: ['S3_BUCKET'], message: 'S3_BUCKET is required when STORAGE_PROVIDER=s3.' })
  if (value.STORAGE_PROVIDER === 's3' && !value.AWS_REGION) context.addIssue({ code: 'custom', path: ['AWS_REGION'], message: 'AWS_REGION is required when STORAGE_PROVIDER=s3.' })
  if (value.NODE_ENV === 'production' && value.S3_ENDPOINT && !value.S3_ENDPOINT.startsWith('https://')) context.addIssue({ code: 'custom', path: ['S3_ENDPOINT'], message: 'Production S3_ENDPOINT must use HTTPS.' })
})

export function readEnv(source = process.env) {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const details = result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join('; ')
    throw new Error(`Invalid server environment: ${details}`)
  }
  return result.data
}
