import { test, expect } from '../fixtures/base.js';
import { installFakeSpeech } from '../helpers/fakeSpeech.js';

// Key the app uses to remember an unlocked office session (see src/utils/officeAuth.js).
const OFFICE_SESSION_KEY = 'ges-office-unlocked';

test.describe('Office portal: fill the admission details by voice', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => sessionStorage.setItem(key, '1'), OFFICE_SESSION_KEY);
    await installFakeSpeech(page);
  });

  test('one spoken sentence fills every field and the test can be started', async ({ officePage, page }) => {
    await officePage.goto();

    await page.getByRole('button', { name: 'Speak all details' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Listening' })).toBeVisible();

    await page.evaluate(() =>
      window.__speak(
        'student name is Yash Dilip Kadam, date of birth is 15/06/2018. Then I will say, he is applying for second standard. '
        + "Then I will say his parent or guardian name is Dilip Nagarov Kadam. And its parent's WhatsApp number is 9876543210",
      ),
    );

    await expect(page.getByRole('textbox', { name: /^Student name/ })).toHaveValue('Yash Dilip Kadam');
    await expect(page.getByLabel('Date of birth')).toHaveValue('2018-06-15');
    await expect(page.getByLabel('Applying for')).toHaveValue('std2');
    await expect(page.getByRole('textbox', { name: /^Parent \/ guardian name/ })).toHaveValue('Dilip Nagarov Kadam');
    await expect(page.getByLabel('Parent WhatsApp number')).toHaveValue('9876543210');

    // What was understood is shown to the user
    const summary = page.getByRole('list', { name: 'Fields filled by voice' });
    await expect(summary).toContainText('Student name: Yash Dilip Kadam');
    await expect(summary).toContainText('Class: 2nd');

    // Stop, then go straight to the test
    await page.getByRole('button', { name: 'Stop and fill' }).click();
    const start = page.getByRole('button', { name: 'Start Admission Test' });
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.getByText(/Application ID:/)).toBeVisible();
  });

  test('tapping the mic clears the details that were there before', async ({ officePage, page }) => {
    await officePage.goto();
    await page.getByRole('textbox', { name: /^Student name/ }).fill('Old Student');
    await page.getByLabel('Date of birth').fill('2015-01-01');
    await page.getByLabel('Applying for').selectOption('std5');
    await page.getByRole('textbox', { name: /^Parent \/ guardian name/ }).fill('Old Parent');
    await page.getByLabel('Parent WhatsApp number').fill('9000000000');

    await page.getByRole('button', { name: 'Speak all details' }).click();

    await expect(page.getByRole('textbox', { name: /^Student name/ })).toHaveValue('');
    await expect(page.getByLabel('Date of birth')).toHaveValue('');
    await expect(page.getByLabel('Applying for')).toHaveValue('std1');
    await expect(page.getByRole('textbox', { name: /^Parent \/ guardian name/ })).toHaveValue('');
    await expect(page.getByLabel('Parent WhatsApp number')).toHaveValue('');

    // Only the new details are in the form afterwards
    await page.evaluate(() => window.__speak('student name is Anaya Patil'));
    await expect(page.getByRole('textbox', { name: /^Student name/ })).toHaveValue('Anaya Patil');
    await expect(page.getByLabel('Date of birth')).toHaveValue('');
  });

  test('date of birth is understood however it is said', async ({ officePage, page }) => {
    await officePage.goto();
    await page.getByRole('button', { name: 'Speak all details' }).click();

    for (const spoken of [
      '15-6-2018',
      '15th of March, 2018',
      '15 slash 6 slash 2018',
      'fifteen june two thousand eighteen',
    ]) {
      const expected = spoken.includes('March') ? '2018-03-15' : '2018-06-15';
      await page.evaluate((text) => window.__speak(`student name is Yash date of birth ${text}`), spoken);
      await expect(page.getByLabel('Date of birth'), spoken).toHaveValue(expected);
    }
  });

  test('fields can be spoken in any order and in separate sentences', async ({ officePage, page }) => {
    await officePage.goto();
    await page.getByRole('button', { name: 'Speak all details' }).click();

    await page.evaluate(() => window.__speak('parent name is suresh patil'));
    await expect(page.getByRole('textbox', { name: /^Parent \/ guardian name/ })).toHaveValue('Suresh Patil');

    // The speech engine keeps everything said so far
    await page.evaluate(() => window.__speak('parent name is suresh patil student name anaya patil joining nursery'));
    await expect(page.getByRole('textbox', { name: /^Student name/ })).toHaveValue('Anaya Patil');
    await expect(page.getByLabel('Applying for')).toHaveValue('nursery');
    await expect(page.getByRole('textbox', { name: /^Parent \/ guardian name/ })).toHaveValue('Suresh Patil');
  });

  test('a wrong phone number length is pointed out', async ({ officePage, page }) => {
    await officePage.goto();
    await page.getByRole('button', { name: 'Speak all details' }).click();
    await page.evaluate(() => window.__speak('student name is Yash whatsapp number 9 9 9 9 9 9 9'));
    await page.getByRole('button', { name: 'Stop and fill' }).click();

    await expect(page.getByText('has 7 digits')).toBeVisible();
  });

  test('saying nothing useful explains what to say', async ({ officePage, page }) => {
    await officePage.goto();
    await page.getByRole('button', { name: 'Speak all details' }).click();
    await page.evaluate(() => window.__speak('hello hello'));
    await page.getByRole('button', { name: 'Stop and fill' }).click();

    await expect(page.getByText('No field names heard')).toBeVisible();
  });
});
