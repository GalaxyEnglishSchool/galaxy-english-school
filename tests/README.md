# Galaxy English School – End-to-End Tests

Playwright tests for the Galaxy English School website. They open the real site in a browser and check what a visitor sees and does: navigation, content, the admission form, the language toggle, the office portal, accessibility, and site health.

## Prerequisites

- Node.js 24 (the version CI uses)
- Dependencies installed in **both** folders (the tests build and serve the app from the folder above)

```powershell
# from the project root
npm ci

# from the tests folder
cd tests
npm ci
npx playwright install chromium
```

Firefox and WebKit are also configured. Install them with `npx playwright install` if you want to run them.

## Running the tests

**Run every command from inside the `tests/` folder.** The scripts are in `tests/package.json`, not in the project root.

```powershell
cd tests
npm test
```

This runs all specs on chromium, firefox and webkit. For day-to-day work, chromium alone (same as CI) is faster:

```powershell
npm run test:chromium
```

| Goal | Command |
|---|---|
| All tests, all browsers | `npm test` |
| All tests, chromium only (same as CI) | `npm run test:chromium` |
| Quick smoke check (`@smoke` tests only) | `npm run test:smoke` |
| Watch the browser while it runs | `npm run test:headed` |
| Interactive UI mode | `npm run test:ui` |
| Debug step by step | `npm run test:debug` |
| Open the last HTML report | `npm run report` |
| Record a new test | `npm run codegen` |

### Running a single file or test

```powershell
# one file
npx playwright test e2e/navigation.spec.js --project=chromium

# tests whose title contains a word
npx playwright test --project=chromium -g "language"

# only the tests that failed last time
npx playwright test --project=chromium --last-failed
```

## How the site is served

By default the config builds the site (`npm run build`), starts `vite preview` on port 4173 and runs the tests against `http://localhost:4173/galaxy-english-school/`. The first run takes longer because of the build.

To test a site that is already running (for example the dev server or the live site), set `BASE_URL`. Nothing is started or built in that case:

```powershell
$env:BASE_URL = "http://localhost:5173/galaxy-english-school/"
npm run test:chromium
```

On CI (`CI=true`) the build is skipped because `dist/` is already built by the previous job.

## What is tested

| File (in `tests/e2e/`) | Covers |
|---|---|
| `homepage-content.spec.js` | Hero, stats counters, About, gallery, facilities, academics, achievements, journey, footer |
| `navigation.spec.js` | Header links, scrolling to sections, Office Tools link, keyboard navigation |
| `contact-form.spec.js` | Admission enquiry form (WhatsApp network call is mocked), contact details |
| `language-toggle.spec.js` | English / Marathi switch and cookie persistence |
| `office-portal.spec.js` | Office password gate and the office tools tabs |
| `address-confirm.spec.js` | Bus Fees: the home address is confirmed (and can be edited) in a popup before the route is shown |
| `pdf-watermark.spec.js` | Print / PDF: downloads the PDF and checks the faded school logo is drawn behind the text on every page |
| `pdf-bus-fees.spec.js` | Print / PDF: a calculated bus quote is on the downloaded PDF by default, and switching it off removes it |
| `voice-input.spec.js` | Mic buttons on student name, parent name and home address (fake speech engine) |
| `voice-form-fill.spec.js` | "Speak all details": one spoken sentence fills the whole admission details form |
| `voice-parser.spec.js` | The spoken-sentence parser (dates, class, phone numbers); no browser needed |
| `mobile-responsive.spec.js` | Hamburger menu, no sideways scroll, gallery carousel on mobile |
| `accessibility-seo.spec.js` | Page language, meta tags, landmarks, alt text, accessible names |
| `site-health.spec.js` | Page is served, JS bundle downloads, no console errors, no broken images or failed requests, load time |
| `homepageUItest.spec.js` | Original basic homepage UI check |

Tests tagged `@smoke` are the fast, most important checks. Run them with `npm run test:smoke`.

## Project layout

```
tests/
├── playwright.config.js    # browsers, timeouts, reporter, web server
├── package.json            # test scripts
└── tests/
    ├── e2e/                # the spec files listed above
    ├── fixtures/base.js    # shared test object: blocks third-party hosts, provides page objects
    ├── helpers/fakeSpeech.js # fake browser speech recognition (tests have no microphone)
    ├── pages/              # page objects (HomePage, OfficePage) holding all locators
    └── helpers/scroll.js   # scrolls the whole page to load lazy content
```

Write new specs with `import { test, expect } from '../fixtures/base.js'` so they get the page objects and the third-party blocking (Google Fonts and Google Translate are blocked so tests do not depend on them).

## Reports and failure artifacts

- The HTML report is written to `tests/playwright-report/` and **does not open automatically**. View it with `npm run report`.
- For failed tests, a screenshot and a trace are kept in `tests/test-results/`. Video is recorded only on CI.
- Open a trace with `npx playwright show-trace <path-to>/trace.zip`.
- Both folders are git-ignored.

## Configuration notes

- Timeouts: 45 s per test, 15 s per assertion. Several sections are lazy-loaded, so a slow machine can need the extra time.
- `reducedMotion: 'reduce'` is set on purpose. The site has endless CSS animations (for example the Joy guide), and Playwright waits for a button to stop moving before clicking it, so without this clicks can time out. The site honours `prefers-reduced-motion`.
- On CI, tests run with 1 worker and 2 retries. Locally there are no retries and Playwright picks the worker count.

## CI

`.github/workflows/deploy.yml` builds the site, runs `npx playwright test --project=chromium` in the `e2etest` job, and deploys to GitHub Pages only if the tests pass. The report is uploaded as the `playwright-report` artifact on the workflow run.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Missing script: "test:chromium"` | You are in the project root. Run `cd tests` first, or use `npm --prefix tests run test:chromium`. |
| `Executable doesn't exist ... run npx playwright install` | Run `npx playwright install chromium` inside `tests/`. |
| Port 4173 already in use | Stop the other `vite preview` process, or set `BASE_URL` to the running site. |
| Tests time out on a slow or busy machine | Close heavy programs, or run with fewer workers: `npx playwright test --project=chromium --workers=2`. |
