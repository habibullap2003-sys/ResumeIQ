# ResumeIQ

ResumeIQ is a React/Vite frontend with an optional Node.js/Express API and PostgreSQL persistence foundation. The existing frontend demo remains available when `VITE_API_BASE_URL` is unset. When configured, registration, login, session restoration, logout, and profile editing use the API and HTTP-only session cookies.

## Requirements

- Node.js 22.13 or newer (required by the selected PDF parsing runtime)
- PostgreSQL 14 or newer for persistent API use

## Local setup

```bash
npm install
npm --prefix server install
cp server/.env.example server/.env
```

Set `DATABASE_URL` to a PostgreSQL database and replace `JWT_SECRET` with at least 32 random characters in `server/.env`. Set `CLIENT_URL` to the frontend origin. For frontend/backend auth, copy `.env.example` to `.env` and set `VITE_API_BASE_URL=/api/v1`; Vite proxies `/api` and `/health` to `http://localhost:4000` by default.

```bash
npm run db:generate
npm run db:validate
npm run db:migrate
npm run dev:server
```

In a second terminal run `npm run dev` for the frontend. The API exposes `GET /health`, which checks database connectivity.

## Checks

```bash
npm run lint
npm run test
npm run build
npm run lint:server
npm run test:server
```

## Backend currently implemented

- Prisma PostgreSQL schema and initial migration for users/profiles, resumes/versions, analyses/skills, jobs/saved jobs, applications, AI conversations, reset and verification tokens, and preferences.
- Express API under `/api/v1`, Zod request validation, Helmet, credentialed CORS allowlist, request limits, origin checks, and double-submit CSRF tokens for unsafe requests.
- Register, login, current session, logout, profile read/update/delete endpoints. Passwords use bcrypt; sessions use JWT in an HTTP-only cookie. No session token or password is persisted by the frontend when API mode is enabled.
- API-backed login, registration, session restore, logout, and profile editing in the existing frontend.
- Consent-based PDF/DOCX upload, signature checks, text extraction, conservative section/contact parsing, user-owned resume listing/view/download/delete/version endpoints, and configurable local storage adapter.
- Persisted deterministic resume analysis with a fixed 100-point breakdown and text evidence, scoped to the authenticated user.
- A user-scoped dashboard metrics API and account-backed resume library/history screens when API mode is enabled.
- User-owned application tracker with validated CRUD/status updates, date fields, filtering, and account-backed dashboard totals.
- Optional official Adzuna job search, short-lived provider-result caching, normalized PostgreSQL job records, saved jobs, and source attribution. Search returns a configuration error until credentials are provided.
- Optional structured OpenAI/Gemini resume wording proposals with explicit consent, schema validation, source-quote grounding, unsupported-number/skill/word checks, and no automatic edits.

## Still not implemented

Interview preparation and the conversational career assistant are not implemented yet. Email verification/reset delivery is not implemented. The browser analyzer continues to use its local deterministic heuristic when API mode is disabled. Live Adzuna listings require an Adzuna app ID/key and provider terms. AI improvement requires `AI_PROVIDER=openai` with `OPENAI_API_KEY`, or `AI_PROVIDER=gemini` with `GEMINI_API_KEY`; provider/model calls have not been exercised without credentials.

## Deployment notes

Deploy the API as a separate Node.js service with `server` as its working directory, run `npm start`, and provide `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `SERVER_PORT`, and `NODE_ENV`. Production `CLIENT_URL` values must be HTTPS origins. Set `TRUST_PROXY_HOPS` to the exact number of trusted proxies in front of the API (leave `0` if directly exposed); incorrect proxy trust weakens IP based rate limiting. Apply migrations with `npm run prisma:migrate` from `server/` during release. For durable resume files in production, select `STORAGE_PROVIDER=s3` and provide `S3_BUCKET` and `AWS_REGION`; use the host's IAM role/credential chain where possible. Local disk storage is for development and single-instance use. For live jobs, set `JOB_PROVIDER=adzuna`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, and `ADZUNA_COUNTRY` after registering with Adzuna. Set `COOKIE_SAME_SITE=none` when the frontend and API are cross-site; production cookies then require HTTPS. Configure the frontend build variable `VITE_API_BASE_URL` to the API origin followed by `/api/v1`. These API endpoints must be served over HTTPS in production.

The current Vercel config is for the frontend SPA only. It does not deploy the Express API. Never put database or JWT secrets in Vite variables.

### Deploying both apps from this repository on Vercel

Create two Vercel projects connected to the same GitHub repository:

1. Frontend project root: repository root. Keep the Vite build command and `dist` output. Set `VITE_API_BASE_URL` to the backend deployment URL ending in `/api/v1`.
2. API project root: `server/`. Vercel detects the default-exported Express app in `src/server.js`. Set `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV=production`, `COOKIE_SAME_SITE`, and `TRUST_PROXY_HOPS` in the API project's environment. Add provider and storage settings only when those integrations are configured.

Deploy the API first, set its public HTTPS origin in `CLIENT_URL`, then set its HTTPS origin plus `/api/v1` in the frontend's `VITE_API_BASE_URL` and redeploy the frontend. Apply `npm run prisma:migrate` from `server/` only after confirming the production database connection. The Vercel Hobby plan has usage limits and is subject to its eligibility terms; availability and pricing are controlled by Vercel and are not guaranteed to remain free indefinitely.

#### Production API environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production`. |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma. The schema does not use `DIRECT_URL`. |
| `JWT_SECRET` | Yes | Random secret, at least 32 characters; keep only in the API project's environment. |
| `CLIENT_URL` | Yes | Exact HTTPS frontend origin allowed by CORS. |
| `COOKIE_SAME_SITE` | Yes for split Vercel domains | Use `none` with HTTPS for cross-site cookies; browser third-party cookie policies can still block cookies. A same-site custom domain/proxy arrangement is more reliable. |
| `TRUST_PROXY_HOPS` | Yes | Set only to the verified number of trusted proxies; do not guess this value. |
| `STORAGE_PROVIDER` | For production resumes | Set to `s3`; Vercel local filesystem storage is ephemeral. |
| `S3_BUCKET`, `AWS_REGION` | With S3 | Private bucket and region. Use the AWS SDK credential chain; on Vercel, configure suitable AWS access credentials as protected API environment variables. `S3_ENDPOINT` is optional for S3-compatible services and must use HTTPS in production. |
| `JOB_PROVIDER`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `ADZUNA_COUNTRY` | For live jobs | Omit/disable jobs if credentials are unavailable. |
| `AI_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL` | For OpenAI | Provider key stays in the API environment. |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` | For Gemini | Provider key stays in the API environment. |

The API accepts `RESUME_STORAGE_DIR` and `RESUME_MAX_FILE_SIZE` for local/private server setup; do not rely on local disk for Vercel production. No email-provider or Redis variables are currently implemented. `VITE_API_BASE_URL` belongs only in the frontend project and is public.
