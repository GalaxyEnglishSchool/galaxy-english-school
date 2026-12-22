// @ts-check
import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });


/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  // Locally cap the workers: with one per CPU core the cold preview server can
  // stall on the lazy-loaded chunks and the first tests time out waiting for #contact.
  workers: process.env.CI ? 1 : 4,
  /* Per-test and per-assertion time limits */
  timeout: 45 * 1000,
  expect: { timeout: 15 * 1000 },
  /* Console output + an HTML report that never auto-opens (so CI and terminals do not hang) */
  reporter: [['list'], ['html', { open: 'never' }]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    // trailing slash matters, so page.goto('./') stays inside /galaxy-english-school/
    baseURL: (process.env.BASE_URL || 'http://localhost:4173/galaxy-english-school/').replace(/\/?$/, '/'),
    locale: 'en-US',

    // The site has endless CSS animations (Joy guide pulse/wave). Playwright waits for a
    // button to stop moving before clicking it, so those animations make clicks time out.
    // The site honours prefers-reduced-motion, so ask for it.
    reducedMotion: 'reduce',

    // Debug artifacts: kept only for failed tests, attached to the HTML report.
    screenshot: 'only-on-failure',
    // Video encoding is slow on busy machines and made browser teardown time out locally,
    // so record video on CI only.
    video: process.env.CI ? 'retain-on-failure' : 'off',
    trace: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
    /* Serve the built site before the tests */
    webServer: process.env.BASE_URL
    ? undefined   // BASE_URL set = test an already running site, start nothing
    : {
        command: process.env.CI
          ? 'npm run preview -- --port 4173 --strictPort'                    // CI: dist/ is already built
          : 'npm run build && npm run preview -- --port 4173 --strictPort',  // local: build first
        cwd: '..',                        // the app root, one folder above tests/
        url: 'http://localhost:4173/galaxy-english-school/',
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
      },
});

