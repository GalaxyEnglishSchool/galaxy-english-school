import { test, expect } from '../fixtures/base.js';

test.describe('Admission enquiry form', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('has labelled fields and the expected grade options', { tag: '@smoke' }, async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Admission enquiry form' })).toBeVisible();
    await expect(page.getByLabel('Parent / Student Name')).toHaveAttribute('placeholder', 'Your name');
    await expect(page.getByLabel('Phone Number')).toHaveAttribute('type', 'tel');
    await expect(page.getByLabel('Grade / Program').locator('option')).toHaveText([
      'Select grade or program',
      'Play Group to Sr KG',
      'Std 1st to 10th',
      'Std 11th & 12th',
    ]);
  });

  test('empty submit is blocked by browser validation and opens nothing', async ({ page, context }) => {
    const name = page.getByLabel('Parent / Student Name');

    await page.getByRole('button', { name: 'Send Enquiry on WhatsApp' }).click();

    await expect(name).toBeFocused();
    expect(await name.evaluate((input) => input.validity.valueMissing)).toBe(true);
    expect(context.pages()).toHaveLength(1);
  });

  test('submitting opens WhatsApp with the entered details (network mocked)', async ({ page, context }) => {
    // Never talk to the real WhatsApp: answer the request ourselves.
    await context.route('https://wa.me/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<h1>WhatsApp (mocked)</h1>',
      }),
    );

    await page.getByLabel('Parent / Student Name').fill('Test Parent');
    await page.getByLabel('Phone Number').fill('+91 90000 00000');
    await page.getByLabel('Grade / Program').selectOption('Std 1st to 10th');

    const [whatsapp] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: 'Send Enquiry on WhatsApp' }).click(),
    ]);

    await expect(whatsapp).toHaveURL(/^https:\/\/wa\.me\/919420811484\?text=/);

    const message = new URL(whatsapp.url()).searchParams.get('text');
    expect(message).toContain('Hello! I would like to enquire about admission at Galaxy English School.');
    expect(message).toContain('Name: Test Parent');
    expect(message).toContain('Phone: +91 90000 00000');
    expect(message).toContain('Grade: Std 1st to 10th');
  });
});

test.describe('Contact details', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('phone and email links use tel: and mailto:', async ({ homePage }) => {
    const contact = homePage.contactSection;

    await expect(contact.getByRole('link', { name: '+91 94208 11484' })).toHaveAttribute(
      'href',
      'tel:+91 94208 11484',
    );
    await expect(contact.getByRole('link', { name: /@gmail\.com$/ })).toHaveAttribute(
      'href',
      /^mailto:/,
    );
  });

  test('WhatsApp and map links open safely in a new tab', async ({ homePage }) => {
    const contact = homePage.contactSection;

    const whatsapp = contact.getByRole('link', { name: 'Chat on WhatsApp' });
    await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa\.me\/919420811484\?text=/);

    const links = [
      whatsapp,
      contact.getByRole('link', { name: 'Get Directions' }),
      contact.getByRole('link', { name: 'Open Galaxy English School location in Google Maps' }),
    ];
    for (const link of links) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }

    await expect(contact.getByRole('link', { name: 'Get Directions' })).toHaveAttribute(
      'href',
      /^https:\/\/maps\.app\.goo\.gl\//,
    );
  });

  test('shows opening hours', async ({ homePage }) => {
    await expect(homePage.contactSection.getByText('Mon – Sat: School Hours')).toBeVisible();
  });
});
