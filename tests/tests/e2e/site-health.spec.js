import { test, expect } from '../fixtures/base.js';
import { scrollThroughPage } from '../helpers/scroll.js';

test.describe('Site health: HTTP / API level', () => {
  test('home page is served as HTML', { tag: '@smoke' }, async ({ request }) => {
    const response = await request.get('./');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');
    expect(await response.text()).toContain('<div id="root"></div>');
  });

  test('the JavaScript bundle referenced by the page can be downloaded', async ({ request }) => {
    const html = await (await request.get('./')).text();
    const scriptPath = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
    expect(scriptPath, 'a script tag in index.html').toBeTruthy();

    const script = await request.get(scriptPath);

    expect(script.ok()).toBeTruthy();
    expect(script.headers()['content-type']).toMatch(/javascript/);
  });

  test('404.html fallback for GitHub Pages deep links exists', async ({ request }) => {
    const response = await request.get('404.html');

    expect(response.ok()).toBeTruthy();
    expect(await response.text()).toContain('<div id="root"></div>');
  });
});

test.describe('Site health: browser level', () => {
  test('loading and scrolling the whole page raises no JavaScript errors', { tag: '@smoke' }, async ({ homePage, page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await homePage.goto();
    await scrollThroughPage(page);

    expect(errors, 'uncaught exceptions on the page').toEqual([]);
  });

  test('no same-site request fails or returns an error status', async ({ homePage, page, baseURL }) => {
    const { origin } = new URL(baseURL);
    const problems = [];

    page.on('response', (response) => {
      if (response.url().startsWith(origin) && response.status() >= 400) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });
    page.on('requestfailed', (request) => {
      if (request.url().startsWith(origin)) {
        problems.push(`FAILED ${request.url()} (${request.failure()?.errorText})`);
      }
    });

    await homePage.goto();
    await scrollThroughPage(page);
    await page.waitForLoadState('networkidle');

    expect(problems).toEqual([]);
  });

  test('no image on the page is broken', async ({ homePage, page }) => {
    await homePage.goto();
    await scrollThroughPage(page);
    await page.waitForLoadState('networkidle');

    const brokenImages = await page.$$eval('img', (images) =>
      images
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.currentSrc || img.src),
    );

    expect(brokenImages, 'images that failed to load').toEqual([]);
  });

  test('home page finishes loading in a reasonable time', async ({ homePage, page }) => {
    await homePage.goto();

    const loadMs = await page.evaluate(() => {
      const [navigation] = performance.getEntriesByType('navigation');
      return navigation.domContentLoadedEventEnd;
    });

    // Generous budget: this guards against big regressions, not micro-optimisation.
    expect(loadMs).toBeLessThan(5000);
  });
});
