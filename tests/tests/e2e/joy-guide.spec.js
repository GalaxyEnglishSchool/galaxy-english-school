import { test, expect } from '../fixtures/base.js';

const INTRO_STORAGE_KEY = 'galaxy-joy-intro-seen';

test.describe('Joy guide', () => {
  test('first-time visitor sees the intro and can dismiss it', async ({ homePage, page }) => {
    await homePage.goto();

    await expect(page.getByText(/Hi! I'm Joy/)).toBeVisible();

    await page.getByRole('button', { name: 'Got it!' }).click();

    await expect(page.getByRole('button', { name: 'Got it!' })).toHaveCount(0);
    // The choice is remembered in localStorage
    expect(await page.evaluate((key) => localStorage.getItem(key), INTRO_STORAGE_KEY)).toBe('1');
  });

  test('returning visitor does not see the "Got it!" prompt', async ({ homePage, page }) => {
    // Pre-seed localStorage before any page script runs.
    await page.addInitScript((key) => localStorage.setItem(key, '1'), INTRO_STORAGE_KEY);
    await homePage.goto();

    await expect(page.getByRole('button', { name: 'Start site tour' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Got it!' })).toHaveCount(0);
  });

  test('guided tour can be started, navigated and skipped', async ({ homePage, page }) => {
    await homePage.goto();
    await page.getByRole('button', { name: 'Start site tour' }).click();

    const tour = page.getByRole('dialog', { name: 'Joy guided tour' });
    await expect(tour).toBeVisible();
    await expect(tour.getByText(/Step 1 of \d+/)).toBeVisible();
    await expect(tour.getByRole('button', { name: 'Back' })).toHaveCount(0);

    await tour.getByRole('button', { name: /Next/ }).click();
    await expect(tour.getByText(/Step 2 of \d+/)).toBeVisible();

    await tour.getByRole('button', { name: 'Back' }).click();
    await expect(tour.getByText(/Step 1 of \d+/)).toBeVisible();

    await tour.getByRole('button', { name: 'Skip' }).click();
    await expect(tour).toBeHidden();
  });

  test('guided tour walks through every step and finishes with "Done"', async ({ homePage, page }) => {
    await homePage.goto();
    await page.getByRole('button', { name: 'Start site tour' }).click();

    const tour = page.getByRole('dialog', { name: 'Joy guided tour' });
    const stepLabel = await tour.getByText(/Step 1 of \d+/).textContent();
    const total = Number(stepLabel.match(/of (\d+)/)[1]);
    expect(total).toBeGreaterThan(5);

    for (let step = 2; step <= total; step++) {
      await tour.getByRole('button', { name: /Next/ }).click();
      await expect(tour.getByText(`Step ${step} of ${total}`)).toBeVisible();
    }

    await tour.getByRole('button', { name: 'Done' }).click();
    await expect(tour).toBeHidden();
  });
});
