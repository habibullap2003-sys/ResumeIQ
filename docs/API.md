# ResumeIQ API v1

Base path: `/api/v1`. Success responses use `{ "data": ... }`; errors use `{ "error": { "code", "message", "fields?" } }`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/auth/csrf` | Public | Issues a CSRF cookie and returns the token for the next unsafe request. |
| POST | `/auth/register` | Public + CSRF | Validates fields, hashes the password, creates the user/profile/preferences, and starts a cookie session. |
| POST | `/auth/login` | Public + CSRF | Verifies credentials and starts a cookie session. |
| GET | `/auth/me` | Session | Returns the authenticated user. |
| POST | `/auth/logout` | CSRF | Clears session and CSRF cookies. |
| GET | `/profile` | Session | Gets the current user's name and email. |
| PATCH | `/profile` | Session + CSRF | Updates the current user's name and email. |
| DELETE | `/profile` | Session + CSRF | Deletes the current user; configured cascade relations remove owned data. |
| POST | `/resumes` | Session + CSRF | Stores a consented PDF or DOCX, extracts text and detected sections, and creates version 1. Multipart field `file` is required; `consentToStore=true` is required. |
| GET | `/resumes` | Session | Lists the caller's resumes with pagination. |
| GET | `/resumes/:id` | Session | Reads the caller's resume metadata and extracted content. |
| GET | `/resumes/:id/file` | Session | Downloads the caller's original file as an attachment. |
| GET | `/resumes/:id/versions` | Session | Lists versions for a resume owned by the caller. |
| DELETE | `/resumes/:id` | Session + CSRF | Deletes the caller's resume metadata and local file. |
| POST | `/analysis` | Session + CSRF | Creates and persists a deterministic estimated score from an owned resume and supplied job description. |
| GET | `/analysis` | Session | Lists the caller's saved analyses with pagination. |
| GET | `/analysis/:id` | Session | Reads one analysis owned by the caller. |
| DELETE | `/analysis/:id` | Session + CSRF | Deletes one analysis owned by the caller. |
| GET | `/dashboard` | Session | Returns counts/score aggregates and recent analyses from the caller's saved database records. |
| GET | `/jobs` | Session | Searches live Adzuna listings when configured; supports query, location, sort, salary, date, work-type and pagination filters. |
| GET | `/jobs/saved` | Session | Lists saved provider-backed jobs for the current user. |
| POST | `/jobs/saved` | Session + CSRF | Saves a job ID returned in a current live search response. |
| DELETE | `/jobs/saved/:id` | Session + CSRF | Removes a saved job owned by the current user. |
| POST | `/ai/resume-improvement` | Session + CSRF + AI consent | Requests structured wording proposals for an owned resume; output is grounded, validated, and never applied automatically. |
| POST | `/applications` | Session + CSRF | Creates a user-entered application record. |
| GET | `/applications` | Session | Searches and filters application records owned by the current user. |
| GET | `/applications/:id` | Session | Reads one application owned by the current user. |
| PATCH | `/applications/:id` | Session + CSRF | Updates an application owned by the current user. |
| DELETE | `/applications/:id` | Session + CSRF | Deletes an application owned by the current user. |

`GET /health` is outside the versioned prefix and runs `SELECT 1` against the configured PostgreSQL database. It returns 503 when the database cannot be reached.

The session cookie is HTTP-only, seven days, and uses `SameSite=Lax` locally. Production defaults to `SameSite=None; Secure` for separately hosted frontend/API origins; set `CLIENT_URL` to the exact trusted origin(s). Unsafe routes require both an allowed origin and a matching `resumeiq_csrf` cookie / `X-CSRF-Token` header. Authentication endpoints are rate limited.

AI resume improvement uses the configured OpenAI or Gemini provider when keys are set; without credentials it returns an explicit configuration error. Live job search returns results only from Adzuna when configured. Application records come only from authenticated user input.
