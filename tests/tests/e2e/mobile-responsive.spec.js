import { test, expect } from '../fixtures/base.js';

// Phone-sized screen for every test in this file (the site switches layout at 1024px).
test.use({ viewport: { width: 390, height: 844 } });

test.describe('Mobile layout', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('hamburger menu opens and closes the navigation', { tag: '@smoke' }, async ({ homePage }) => {
    const { menuToggle, nav } = homePage;

    await expect(menuToggle).toBeVisible();
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toHaveCSS('opacity', '0');

    await menuToggle.click();
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(nav).toHaveClass(/header__nav--open/);
    await expect(nav).toHaveCSS('opacity', '1');

    await menuToggle.click();
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toHaveCSS('opacity', '0');
  });

  test('choosing a menu link navigates and closes the menu', async ({ homePage, page }) => {
    await homePage.menuToggle.click();
    await homePage.navLink('About').click();

    await expect(page).toHaveURL(/#about$/);
    await expect(homePage.menuToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(homePage.section('about')).toBeInViewport();
  });

  test('language button is available inside the mobile menu', async ({ homePage }) => {
    await homePage.menuToggle.click();
    await expect(homePage.languageButton).toBeVisible();
  });

  test('page does not scroll sideways', async ({ page }) => {
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('gallery switches to a swipeable carousel with next/previous controls', async ({ homePage, page }) => {
    const gallery = homePage.gallery;
    await expect(gallery).toHaveAttribute('aria-roledescription', 'carousel');

    // exact: true, otherwise "slide 1" also matches "slide 10", "slide 11", ...
    const firstDot = gallery.getByRole('tab', { name: 'Go to slide 1', exact: true });
    const secondDot = gallery.getByRole('tab', { name: 'Go to slide 2', exact: true });
    await expect(firstDot).toHaveAttribute('aria-selected', 'true');

    await gallery.getByRole('button', { name: 'Next slide' }).click();
    await expect(secondDot).toHaveAttribute('aria-selected', 'true');

    await gallery.getByRole('button', { name: 'Previous slide' }).click();
    await expect(firstDot).toHaveAttribute('aria-selected', 'true');
  });
});
