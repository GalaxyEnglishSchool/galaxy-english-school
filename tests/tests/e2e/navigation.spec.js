import { test, expect } from '../fixtures/base.js';

// Data-driven: one table, many generated tests.
const SECTION_LINKS = [
  { name: 'Home', href: '#home', section: 'home' },
  { name: 'About', href: '#about', section: 'about' },
  { name: 'Gallery', href: '#gallery', section: 'gallery' },
  { name: 'Academics', href: '#courses', section: 'courses' },
  { name: 'Achievements', href: '#achievements', section: 'achievements' },
  { name: 'Our Journey', href: '#journey', section: 'journey' },
  { name: 'Contact', href: '#contact', section: 'contact' },
];

test.describe('Header navigation', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('logo links back to the top of the page', { tag: '@smoke' }, async ({ homePage }) => {
    await expect(homePage.logoLink).toBeVisible();
    await expect(homePage.logoLink).toHaveAttribute('href', '#home');
  });

  for (const { name, href } of SECTION_LINKS) {
    test(`"${name}" link is visible and points to ${href}`, { tag: '@smoke' }, async ({ homePage }) => {
      const link = homePage.navLink(name);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', href);
    });
  }

  for (const { name, href, section } of SECTION_LINKS.filter((link) => link.name !== 'Home')) {
    test(`clicking "${name}" scrolls to the #${section} section`, async ({ homePage, page }) => {
      await homePage.navLink(name).click();

      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await expect(homePage.section(section)).toBeInViewport();
    });
  }

  test('every in-page nav link has a matching section on the page', async ({ homePage, page }) => {
    const hrefs = await homePage.nav
      .getByRole('link')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute('href')).filter((href) => href?.startsWith('#')),
      );

    expect(hrefs.length).toBeGreaterThanOrEqual(SECTION_LINKS.length);
    for (const href of hrefs) {
      await expect(page.locator(href), `section for ${href} should exist`).toBeAttached();
    }
  });

  test('"Office Tools" opens the staff portal in a new tab', async ({ homePage, context }) => {
    const officeLink = homePage.navLink('Office Tools');
    await expect(officeLink).toHaveAttribute('target', '_blank');
    await expect(officeLink).toHaveAttribute('rel', /noopener/);

    // Start listening for the new tab BEFORE the click that opens it.
    const [officeTab] = await Promise.all([
      context.waitForEvent('page'),
      officeLink.click(),
    ]);

    await expect(officeTab).toHaveURL(/\/galaxy-english-school\/office$/);
    await expect(officeTab.getByRole('heading', { name: 'Office access' })).toBeVisible();
  });

  test('desktop layout hides the hamburger button', async ({ homePage }) => {
    await expect(homePage.menuToggle).toBeHidden();
  });

  test('keyboard: Tab reaches the logo first and Enter follows a focused link', async ({ homePage, page }) => {
    await page.keyboard.press('Tab');
    await expect(homePage.logoLink).toBeFocused();

    await homePage.navLink('About').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#about$/);
  });
});
