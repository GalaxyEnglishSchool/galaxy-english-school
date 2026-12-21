import { test, expect } from '../fixtures/base.js';

// Key the app uses to remember an unlocked office session (see src/utils/officeAuth.js).
const OFFICE_SESSION_KEY = 'ges-office-unlocked';

test.describe('Office portal: password gate', () => {
  test('is locked by default', { tag: '@smoke' }, async ({ officePage }) => {
    await officePage.goto();

    await expect(officePage.gateHeading).toBeVisible();
    await expect(officePage.passwordInput).toBeFocused();
    await expect(officePage.passwordInput).toHaveAttribute('type', 'password');
    await expect(officePage.toolTabs).toHaveCount(0);
  });

  test('a wrong password shows an error and clears the field', async ({ officePage }) => {
    await officePage.goto();

    await officePage.unlockWith('definitely-not-the-password');

    await expect(officePage.errorAlert).toHaveText('Incorrect password. Please try again.');
    await expect(officePage.passwordInput).toHaveValue('');
    await expect(officePage.gateHeading).toBeVisible();
  });

  test('typing again clears the error message', async ({ officePage }) => {
    await officePage.goto();
    await officePage.unlockWith('wrong');
    await expect(officePage.errorAlert).toBeVisible();

    await officePage.passwordInput.pressSequentially('abc');

    await expect(officePage.errorAlert).toHaveCount(0);
  });

  test('"Back to website" returns to the home page', async ({ officePage, homePage, page }) => {
    await officePage.goto();

    await officePage.backLink.click();

    await expect(page).toHaveURL(/\/galaxy-english-school\/?$/);
    await expect(homePage.heroTitle).toBeVisible();
  });
});

test.describe('Office portal: tools (unlocked session)', () => {
  // Skip the login UI by seeding the session the app itself would create.
  // The real password is never used (or stored) in the tests.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => sessionStorage.setItem(key, '1'), OFFICE_SESSION_KEY);
  });

  test('shows the four office tools', async ({ officePage }) => {
    await officePage.goto();

    await expect(officePage.gateHeading).toHaveCount(0);
    await expect(officePage.toolTabs.getByRole('tab')).toHaveCount(4);
    for (const name of ['Assessment & Fees', 'Bus Fees', 'Print / PDF', 'Analytics']) {
      await expect(officePage.tab(name)).toBeVisible();
    }
  });

  test('"Assessment & Fees" is the default tab', async ({ officePage }) => {
    await officePage.goto();

    await expect(officePage.tab('Assessment & Fees')).toHaveAttribute('aria-selected', 'true');
    await expect(officePage.tab('Bus Fees')).toHaveAttribute('aria-selected', 'false');
  });

  test('?tab=bus opens the Bus Fees tool directly', async ({ officePage }) => {
    await officePage.goto('bus');

    await expect(officePage.tab('Bus Fees')).toHaveAttribute('aria-selected', 'true');
  });

  test('clicking a tab switches the active tool', async ({ officePage }) => {
    await officePage.goto();

    await officePage.tab('Bus Fees').click();

    await expect(officePage.tab('Bus Fees')).toHaveAttribute('aria-selected', 'true');
    await expect(officePage.tab('Assessment & Fees')).toHaveAttribute('aria-selected', 'false');
  });
});
