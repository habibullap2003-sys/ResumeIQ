# ResumeIQ

ResumeIQ is a frontend-only resume analysis demo built with React and Vite.
Users can compare a PDF resume with a job description and review simulated
recommendations. It does not call an AI service or send files to a backend.

## Run locally

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run lint
npm run build
```

## Stack

- React 19 and JavaScript (ES modules)
- Vite
- Tailwind CSS 4
- React Router
- Lucide React, Recharts, React Dropzone, React Hot Toast, and PDF.js

## Source layout

```text
src/
  components/
    common/      Shared controls and feedback components
    layout/      Navigation and application shells
    dashboard/   Dashboard-specific visualizations and summaries
    analyzer/    Resume upload and job description controls
    results/     Analysis report components
  pages/         Landing, auth, dashboard, analyzer, results, history, settings
  data/          Local demo content
  hooks/         Reusable React hooks
  context/       Shared app state where needed
  utils/         Validation, browser storage, and analysis helpers
  App.jsx        Lazy-loaded application route composition
  main.jsx       React entry point and router provider
  index.css      Tailwind import, theme tokens, and global styles
  App.css        Responsive product UI and component styles
```

The visual theme is configured in `src/index.css` using Tailwind's theme
variables and a small set of global browser defaults. `vite.config.js` connects
the React and Tailwind Vite plugins. `main.jsx` mounts the app under
`BrowserRouter`, the app state provider, an error boundary, and toast
notifications. Shared account, preferences, and report state lives in
`context/AppContext.jsx`; reusable UI and route screens are separated by
responsibility.

## Features

- Responsive marketing page, simulated login/signup, dashboard, analyzer,
  report, searchable/filterable history, and settings.
- PDF files are validated and parsed with PDF.js in the browser. The app does
  not upload or persist the original document.
- The report is a transparent simulated keyword comparison with improvement
  prompts. It is not AI-generated or an actual ATS score.
- Demo profile, preferences, and analysis history are stored in browser
  storage. “Remember me” stores the demo session for the browser; otherwise,
  it lasts only for the current tab session.
- The password change and recovery controls are demonstrations only.

## Demo and privacy notes

- Analysis results are explicitly presented as simulated demo analysis, not as
  an actual ATS score.
- Resume parsing and analysis run in the browser. Do not upload sensitive
  documents to this demo.
- Authentication in this project is simulated with browser storage and is not
  secure production authentication. Never use a real password.
- Browser storage is local to this browser profile and can be cleared by the
  user.
