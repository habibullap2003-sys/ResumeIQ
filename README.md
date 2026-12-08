# ResumeIQ

ResumeIQ is a React 19 and Vite career-tool prototype. It extracts selectable PDF text in the browser and compares it with a pasted job description using a deterministic, transparent heuristic. It does not claim to provide an employer ATS score.

## Current capabilities

- Landing page, browser demo sign-up/login, dashboard, PDF analyzer, results, report history, and settings.
- PDF extraction happens in the browser. The original file is not uploaded.
- The analysis score is the sum of six weighted categories: skills (30), experience signals (25), keyword coverage (20), education (10), projects and achievements (10), and document structure (5).
- Reports and demo profile/preferences are stored in this browser's local storage. This is not multi-device or server persistence.
- Analysis is a basic exact-term heuristic. There is no AI, semantic matching, backend, database, secure authentication, live job API, or application tracker in this version. The UI does not present generated candidate claims as fact.

## Run locally

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npm run test
npm run build
```

## Deploy to Vercel

The repository includes `vercel.json` for client-side route fallback. Import the GitHub repository in Vercel with the project root as the root directory, framework preset Vite, build command `npm run build`, and output directory `dist`. No environment variables are needed for this frontend-only prototype.

Pushing to the connected GitHub repository may trigger Vercel deployment if GitHub integration is already configured in the Vercel project. Confirm the build and deployment status in Vercel after the push. This app has no backend to deploy.

## Project structure

```text
src/
  components/  Shared UI and feature components
  context/     Browser demo state
  data/        Illustrative marketing/demo content
  pages/       Landing, authentication demo, analyzer, results, history, settings
  utils/       Local storage, PDF extraction, deterministic analysis
```

## Privacy and limits

Resume text is parsed in the browser. A generated report is persisted in local storage and can contain extracted resume-related terms. Do not use this prototype for confidential resumes or real account passwords. Clear site storage to remove saved demo data. A production version needs server-side authentication, access control, database persistence, consent and retention controls, backend file validation, and provider credentials configured outside the frontend.
