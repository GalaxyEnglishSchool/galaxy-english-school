import { test, expect } from '../fixtures/base.js';
import { installFakeSpeech } from '../helpers/fakeSpeech.js';

// Key the app uses to remember an unlocked office session (see src/utils/officeAuth.js).
const OFFICE_SESSION_KEY = 'ges-office-unlocked';

test.describe('Bus fees: confirm the home address before the route is shown', () => {
  test.beforeEach(async ({ officePage, page }) => {
    await page.addInitScript((key) => sessionStorage.setItem(key, '1'), OFFICE_SESSION_KEY);
    await installFakeSpeech(page);
    await officePage.goto('bus');
  });

  // the popup has a box with the same name, so pick the <input> on the page itself
  const addressBox = (page) => page.getByRole('textbox', { name: /^Student home address/ }).and(page.locator('input'));
  const dialog = (page) => page.getByRole('dialog', { name: 'Confirm home address' });
  const routeMap = (page) => page.getByTitle(/^Directions from school to/);

  test('typing alone does nothing until Enter is pressed', async ({ page }) => {
    await addressBox(page).fill('MIT college');

    await expect(dialog(page)).toHaveCount(0);
    await expect(routeMap(page)).toHaveCount(0);

    await addressBox(page).press('Enter');
    await expect(dialog(page)).toBeVisible();
  });

  test('the popup shows the address (city added) and Go shows the route', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await addressBox(page).press('Enter');

    const popupInput = dialog(page).getByRole('textbox', { name: 'Student home address' });
    await expect(popupInput).toHaveValue('MIT college Sambhajinagar');
    await expect(popupInput).toBeFocused();
    await expect(routeMap(page)).toHaveCount(0); // not before Go

    await dialog(page).getByRole('button', { name: 'Go' }).click();

    await expect(dialog(page)).toHaveCount(0);
    await expect(addressBox(page)).toHaveValue('MIT college Sambhajinagar');
    await expect(routeMap(page)).toHaveAttribute('title', 'Directions from school to MIT college Sambhajinagar');
  });

  test('the address can be edited in the popup before pressing Go', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await addressBox(page).press('Enter');

    const popupInput = dialog(page).getByRole('textbox', { name: 'Student home address' });
    await popupInput.fill('Plot 12, Garkheda Sambhajinagar');
    await popupInput.press('Enter'); // Enter works as Go

    await expect(dialog(page)).toHaveCount(0);
    await expect(addressBox(page)).toHaveValue('Plot 12, Garkheda Sambhajinagar');
    await expect(routeMap(page)).toHaveAttribute('title', 'Directions from school to Plot 12, Garkheda Sambhajinagar');
  });

  test('Cancel and Escape close the popup without showing a route', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await addressBox(page).press('Enter');
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(routeMap(page)).toHaveCount(0);

    await page.getByRole('button', { name: /Show route on map/ }).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(routeMap(page)).toHaveCount(0);
  });

  test('leaving the box with an unconfirmed address opens the popup', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await page.getByLabel('Road distance in kilometres').click(); // click somewhere else

    await expect(dialog(page)).toBeVisible();
  });

  test('tabbing to the mic button does not open the popup', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await addressBox(page).press('Tab');

    await expect(page.getByRole('button', { name: 'Speak student home address' })).toBeFocused();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('the "Show route on map" button opens the popup', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await page.getByRole('button', { name: /Show route on map/ }).click();

    await expect(dialog(page)).toHaveCount(1); // opened once, not twice
    await expect(dialog(page).getByRole('textbox')).toHaveValue('MIT college Sambhajinagar');
  });

  test('a spoken address also goes through the popup', async ({ page }) => {
    await page.getByRole('button', { name: 'Speak student home address' }).click();
    await page.evaluate(() => window.__speak('opposite chate english school'));

    await expect(dialog(page).getByRole('textbox')).toHaveValue('opposite Galaxy English School Sambhajinagar');
    await dialog(page).getByRole('button', { name: 'Go' }).click();
    await expect(routeMap(page)).toBeVisible();
  });

  test('clearing the box removes the route', async ({ page }) => {
    await addressBox(page).fill('MIT college');
    await addressBox(page).press('Enter');
    await dialog(page).getByRole('button', { name: 'Go' }).click();
    await expect(routeMap(page)).toBeVisible();

    await addressBox(page).fill('');
    await expect(routeMap(page)).toHaveCount(0);
  });
});
