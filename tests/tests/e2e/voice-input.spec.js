import { test, expect } from '../fixtures/base.js';
import { installFakeSpeech } from '../helpers/fakeSpeech.js';

// Key the app uses to remember an unlocked office session (see src/utils/officeAuth.js).
const OFFICE_SESSION_KEY = 'ges-office-unlocked';

test.describe('Office portal: voice input (home address)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => sessionStorage.setItem(key, '1'), OFFICE_SESSION_KEY);
    await installFakeSpeech(page);
  });

  test('student and parent name fields have no mic of their own', async ({ officePage, page }) => {
    await officePage.goto();

    await expect(page.getByRole('textbox', { name: /^Student name/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Speak student name' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Speak parent or guardian name' })).toHaveCount(0);
    // The one mic for the whole form is still there
    await expect(page.getByRole('button', { name: 'Speak all details' })).toBeVisible();
  });

  test('home address can be dictated and stops when tapped again', async ({ officePage, page }) => {
    await officePage.goto('bus');
    const address = page.getByRole('textbox', { name: /^Student home address/ }).and(page.locator('input'));

    await page.getByRole('button', { name: 'Speak student home address' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Listening' })).toBeVisible();
    await page.evaluate(() => window.__speak('near MIT college', false)); // still speaking
    await expect(address).toHaveValue(/^near MIT college/);

    await page.getByRole('button', { name: 'Stop voice input for student home address' }).click();
    await expect(page.getByRole('button', { name: 'Speak student home address' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('home address: the old address is cleared and the spoken one replaces it', async ({ officePage, page }) => {
    await officePage.goto('bus');
    const address = page.getByRole('textbox', { name: /^Student home address/ }).and(page.locator('input'));
    await address.fill('Flat 5 Sambhajinagar');

    await page.getByRole('button', { name: 'Speak student home address' }).click();
    await expect(address).toHaveValue('');

    await page.evaluate(() => window.__speak('near MIT college'));
    // The app itself adds "Sambhajinagar" to an address that lacks it
    await expect(address).toHaveValue(/^near MIT college/);
    await expect(address).not.toHaveValue(/Flat 5/);
  });

  test('commonly misheard school name is corrected', async ({ officePage, page }) => {
    await officePage.goto('bus');
    const address = page.getByRole('textbox', { name: /^Student home address/ }).and(page.locator('input'));

    await page.getByRole('button', { name: 'Speak student home address' }).click();
    await page.evaluate(() => window.__speak('opposite chate english school sambaji nagar'));

    await expect(address).toHaveValue('opposite Galaxy English School Sambhajinagar');
  });

  test('a blocked microphone shows a helpful message', async ({ officePage, page }) => {
    await officePage.goto('bus');

    await page.getByRole('button', { name: 'Speak student home address' }).click();
    await page.evaluate(() => window.__speechError('not-allowed'));

    await expect(page.getByRole('alert').filter({ hasText: 'Microphone is blocked' })).toBeVisible();
  });

  test('a session that ends with no text explains what is wrong with the microphone', async ({ officePage, page }) => {
    await officePage.goto('bus');
    const mic = page.getByRole('button', { name: 'Speak student home address' });
    const alert = page.getByRole('alert');

    // Microphone is on but there is only silence: wrong input device or muted
    await mic.click();
    await page.evaluate(() => window.__endSilently({ audio: true, speech: false }));
    await expect(alert).toContainText('hears no sound');

    // Sound was heard but no words were understood
    await mic.click();
    await expect(alert).toHaveCount(0); // the old message goes away when listening again
    await page.evaluate(() => window.__endSilently({ audio: true, speech: true }));
    await expect(alert).toContainText('Could not understand');

    // The microphone never started
    await mic.click();
    await page.evaluate(() => window.__endSilently());
    await expect(alert).toContainText('could not start');
  });

  test('without speech support the fields still work as normal inputs', async ({ officePage, page }) => {
    await page.addInitScript(() => {
      delete window.SpeechRecognition;
      delete window.webkitSpeechRecognition;
      delete window.MediaRecorder;
    });
    await officePage.goto();

    await expect(page.getByRole('button', { name: /^Speak / })).toHaveCount(0);
    const name = page.getByRole('textbox', { name: /^Student name/ });
    await name.fill('Typed Name');
    await expect(name).toHaveValue('Typed Name');
  });
});
