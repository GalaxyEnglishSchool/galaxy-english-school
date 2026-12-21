import { test, expect } from '../fixtures/base.js';

test.describe('SEO basics', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('document language and meta description are set', { tag: '@smoke' }, async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /Maharashtra State Board school in Chh\. Sambhajinagar/,
    );
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
  });

  test('page has exactly one h1', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });
});

test.describe('Accessibility', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('page has the main landmarks exactly once', async ({ page }) => {
    for (const landmark of ['banner', 'navigation', 'main', 'contentinfo']) {
      await expect(page.getByRole(landmark), `${landmark} landmark`).toHaveCount(1);
    }
  });

  test('navigation matches its accessibility snapshot', async ({ homePage }) => {
    await expect(homePage.nav).toMatchAriaSnapshot(`
      - link "Home"
      - link "About"
      - link "Gallery"
      - link "Academics"
      - link "Achievements"
      - link "Our Journey"
      - link "Office Tools"
      - link "Contact"
      - button "Translate to Marathi"
    `);
  });

  test('every image has an alt attribute', async ({ page }) => {
    await expect(page.locator('img:not([alt])')).toHaveCount(0);
  });

  test('every link and button has an accessible name', async ({ page }) => {
    const unnamed = await page.getByRole('link').or(page.getByRole('button')).evaluateAll((elements) =>
      elements
        .filter((el) => !(el.getAttribute('aria-label') || el.textContent.trim() || el.querySelector('img[alt]:not([alt=""])')))
        .map((el) => el.outerHTML.slice(0, 120)),
    );
    expect(unnamed, 'elements without an accessible name').toEqual([]);
  });

  test('external links open in a new tab with rel="noopener"', async ({ page }) => {
    const externalLinks = await page.locator('a[target="_blank"]').all();
    expect(externalLinks.length).toBeGreaterThan(3);

    for (const link of externalLinks) {
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  });

  test('the menu button exposes its state to assistive technology', async ({ homePage, page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await expect(homePage.menuToggle).toHaveAttribute('aria-expanded', 'false');
    await homePage.menuToggle.click();
    await expect(homePage.menuToggle).toHaveAttribute('aria-expanded', 'true');
  });
});
