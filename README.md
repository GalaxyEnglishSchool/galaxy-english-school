# Galaxy English School

Official website for **Galaxy English School**, Chh. Sambhajinagar (Play Group to 12th, Maharashtra State Board).

**Live site:** https://galaxyenglishschool.github.io/galaxy-english-school/

## Features

- Public homepage: hero, about, gallery, facilities, academics, SSC achievements, journey timeline and contact/enquiry form (sends the enquiry on WhatsApp)
- Joy, an interactive site-tour guide
- Marathi translation toggle
- **Office Tools** (`/office`): admission assessment, bus fee calculator, directions map, analytics and PDF print summaries for school staff
- Responsive layout, optimized images, GitHub Pages SPA fallback

## Tech stack

| Area | Technology |
|---|---|
| UI | React 19, React Router 7 |
| Build | Vite 8 |
| Backend (optional) | Supabase (public anon key only) |
| PDF | jsPDF, jspdf-autotable |
| Lint | ESLint |
| End-to-end tests | Playwright |
| Hosting / CI | GitHub Pages, GitHub Actions |

## Getting started

**Requirements:** Node.js 24 (the version CI uses) and npm.

```bash
git clone https://github.com/GalaxyEnglishSchool/galaxy-english-school.git
cd galaxy-english-school
npm ci
npm run dev
```

Open http://localhost:5173/galaxy-english-school/

The app has a base path of `/galaxy-english-school/` (see `vite.config.js`), so always include it in the URL.

### Environment variables (optional)

The site works without them. To enable the Office features that use Supabase, copy `.env.example` to `.env.local` and fill in the values:

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase **public anon** key (never commit a `service_role` key) |
| `VITE_SUPABASE_OFFICE_EMAIL` | Pre-fills the staff email on the Analytics sign-in |

`.env` files are git-ignored. In CI, the same names are stored as GitHub repository secrets.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm run optimize-images` | Optimize images in `src/assets` |

## Project structure

```
galaxy-english-school/
├── .github/workflows/deploy.yml   # CI: e2e tests -> build -> deploy
├── public/                        # Static files
├── src/
│   ├── components/                # Homepage sections + office/ components
│   ├── pages/                     # HomePage, OfficePage
│   ├── data/                      # Site content, quiz and tour data
│   ├── hooks/                     # Reusable React hooks
│   ├── context/                   # React context providers
│   ├── lib/                       # Supabase clients
│   ├── utils/                     # Helpers (PDF, WhatsApp, fees, analytics)
│   └── styles/                    # Shared CSS
├── tests/                         # Playwright end-to-end tests (own package.json)
├── .env.example
├── vite.config.js
└── package.json
```

## End-to-end tests (Playwright)

The tests live in `tests/` and have their own dependencies.

```bash
cd tests
npm ci
npx playwright install chromium
npx playwright test --project=chromium
```

By default, Playwright builds the site, serves it with `vite preview` on port 4173 and runs the tests against it.

Useful commands (run inside `tests/`):

```bash
npx playwright test --project=chromium --headed   # watch the browser
npx playwright test --ui                          # UI mode
npx playwright show-report                        # open the HTML report
npx playwright codegen http://localhost:5173/galaxy-english-school/   # record a test
```

To test an already running site (for example the live one), set `BASE_URL`:

```powershell
$env:BASE_URL = "https://galaxyenglishschool.github.io/galaxy-english-school/"
npx playwright test --project=chromium
```

## CI/CD

The workflow in `.github/workflows/deploy.yml` runs on every push to `main` (and manually via **Run workflow**):

1. **e2etest** – builds the site, runs the Playwright tests against it and uploads the report
2. **build** – builds the production site (only if the tests pass)
3. **deploy** – publishes `dist/` to GitHub Pages (only if the build succeeds)

If the tests fail, nothing is deployed and the current live site stays online. The report is available as the `playwright-report` artifact on the workflow run.

### Required repository secrets

Add these in **Settings → Secrets and variables → Actions** (the build and tests need them if the Office features are used):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_OFFICE_EMAIL`

GitHub Pages must be set to **Source: GitHub Actions** (Settings → Pages).

## Contributing

1. Create a branch from `main`
2. Make your changes, then run `npm run lint` and the Playwright tests
3. Open a pull request into `main`
4. After merge, the workflow tests and deploys the site

## Contact

- Phone: +91 94208 11484
- Email: galaxyenglishschool55@gmail.com
- Website: https://galaxyenglishschool.github.io/galaxy-english-school/