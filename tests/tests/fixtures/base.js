import { test as base, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage.js';
import { OfficePage } from '../pages/OfficePage.js';

// Third-party hosts the site talks to. Tests must not depend on them:
// they make runs slower, flaky and are not what we are testing.
const THIRD_PARTY_HOSTS =
  /(fonts\.googleapis\.com|fonts\.gstatic\.com|translate\.google\.com|translate\.googleapis\.com)/;

/**
 * Custom test object that every spec imports instead of '@playwright/test'.
 *
 *  - blockThirdParty : auto fixture, runs for EVERY test without being requested
 *  - homePage        : Page Object for the home page
 *  - officePage      : Page Object for the /office portal
 */
export const test = base.extend({
  blockThirdParty: [
    async ({ context }, use) => {
      await context.route(THIRD_PARTY_HOSTS, (route) => route.abort());
      await use();
    },
    { auto: true },
  ],

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  officePage: async ({ page }, use) => {
    await use(new OfficePage(page));
  },
});

export { expect };
