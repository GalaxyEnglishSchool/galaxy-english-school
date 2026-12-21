import { test, expect } from '../fixtures/base.js';

/** Read the Google Translate cookie the site writes when the language changes. */
async function getTranslateCookie(context) {
  const cookies = await context.cookies();
  return cookies.find((cookie) => cookie.name === 'googtrans')?.value;
}

test.describe('Language toggle (English / Marathi)', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('starts in English with the Marathi button', async ({ homePage, context }) => {
    await expect(homePage.languageButton).toHaveAccessibleName('Translate to Marathi');
    await expect(homePage.languageButton).toContainText('मराठी');
    expect(await getTranslateCookie(context)).toBeUndefined();
  });

  test('switching to Marathi stores the cookie and survives the page reload', async ({ homePage, context }) => {
    // The click triggers window.location.reload(); expect() retries across it.
    await homePage.languageButton.click();

    await expect(homePage.languageButton).toHaveAccessibleName('Switch to English');
    await expect(homePage.languageButton).toContainText('English');
    expect(await getTranslateCookie(context)).toBe('/en/mr');
  });

  test('switching back restores English', async ({ homePage, context }) => {
    await homePage.languageButton.click();
    await expect(homePage.languageButton).toHaveAccessibleName('Switch to English');

    await homePage.languageButton.click();

    await expect(homePage.languageButton).toHaveAccessibleName('Translate to Marathi');
    expect(await getTranslateCookie(context)).toBe('/en/en');
  });
});
