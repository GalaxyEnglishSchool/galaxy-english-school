import fs from 'node:fs';
import zlib from 'node:zlib';
import { test, expect } from '../fixtures/base.js';

// Key the app uses to remember an unlocked office session (see src/utils/officeAuth.js).
const OFFICE_SESSION_KEY = 'ges-office-unlocked';

/** The text drawn on each PDF page (the zlib-compressed content streams), lower-cased. */
function pdfStreams(pdf) {
  const text = pdf.toString('latin1');
  const pages = [];
  for (const match of text.matchAll(/stream\r?\n/g)) {
    const start = match.index + match[0].length;
    const end = text.indexOf('endstream', start);
    try {
      const content = zlib.inflateSync(pdf.subarray(start, end)).toString('latin1');
      // pages have text, images do not; the PDF writes "(" and ")" as "\(" and "\)"
      if (content.includes('BT')) pages.push(content.toLowerCase().replace(/\\([()])/g, '$1'));
    } catch {
      // not a compressed stream
    }
  }
  return pages;
}

const pdfText = (pdf) => pdfStreams(pdf).join('\n');

test.describe('Print / PDF summary: bus fees', () => {
  test.beforeEach(async ({ officePage, page }) => {
    await page.addInitScript((key) => sessionStorage.setItem(key, '1'), OFFICE_SESSION_KEY);
    await officePage.goto('bus');

    // Get a bus quote: confirm the address, then enter the distance
    const address = page.getByRole('textbox', { name: /^Student home address/ }).and(page.locator('input'));
    await address.fill('MIT college');
    await address.press('Enter');
    await page.getByRole('dialog', { name: 'Confirm home address' }).getByRole('button', { name: 'Go' }).click();
    await page.getByLabel('Road distance in kilometres').fill('5');
    await expect(page.getByRole('button', { name: /Bus facility opted/ })).toHaveAttribute('aria-pressed', 'true');

    // Classwise fees need no assessment, so the PDF can be made straight away
    await officePage.tab('Print / PDF').click();
    await page.getByRole('tab', { name: 'Classwise fees (no assessment)' }).click();
    await page.locator('.office-print__walkin-card').getByLabel('Student name').fill('Test Student');
    await page.getByRole('button', { name: 'Update preview with classwise fees' }).click();
  });

  const downloadPdf = async (page) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    return fs.readFileSync(await download.path());
  };

  test('a calculated bus quote is on the PDF without any extra switch', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Bus facility' })).toBeVisible(); // on the preview

    const text = pdfText(await downloadPdf(page));
    expect(text).toContain('bus facility');
    expect(text).toContain('mit college sambhajinagar'); // the pickup point
    expect(text).toContain('bus fees qr');
  });

  test('bus installments (3 per year, 1st at the start of the service) are on the PDF and the preview', async ({ page }) => {
    const preview = page.getByRole('region', { name: 'Bus fee installments (3 per year)' });
    await expect(preview).toBeVisible();
    await expect(preview.getByRole('rowheader')).toHaveText([
      '1st installment (start of bus service)',
      '2nd installment',
      '3rd installment',
    ]);
    await expect(preview).toContainText('compulsory');

    const text = pdfText(await downloadPdf(page));
    expect(text).toContain('bus fee installments (3 per year)');
    // (long texts wrap onto several lines in the PDF, so check the start of each)
    expect(text).toContain('1st installment');
    expect(text).toContain('2nd installment');
    expect(text).toContain('3rd installment');
    expect(text).toContain('school months: june, july, august, september, october');
    expect(text).toContain('compulsory');
  });

  test('the bus rules start with the yearly Rs. 200 fee increase and are short', async ({ page }) => {
    const text = pdfText(await downloadPdf(page));

    const increase = text.indexOf('1. fee increase: rs. 200/- per month');
    expect(increase, 'rule 1 is the fee increase').toBeGreaterThan(-1);
    expect(text.indexOf('2. only school-authorised buses')).toBeGreaterThan(increase);
    expect(text).toContain('official school qr code');
    expect(text).toContain('minimum bus service period is 6 months');
  });

  test('the parents ethics rules include fees, discipline and meetings', async ({ page }) => {
    const text = pdfText(await downloadPdf(page));

    expect(text).toContain('reserves the right to hold the admission');
    expect(text).toContain('file a legal complaint');
    expect(text).toContain('required study');
    expect(text).toContain('reasonable disciplinary action');
    expect(text).toContain('must attend all meetings');
  });

  test('the signature block sits on the last page, below the rules', async ({ page }) => {
    const streams = pdfStreams(await downloadPdf(page));
    const last = streams[streams.length - 1];

    expect(last).toContain('signature of parent');
    expect(last).toContain('route, pickup or drop changes'); // the last bus rule is on the same page
    // ...and it is drawn once only, not left over on an earlier page
    expect(streams.filter((content) => content.includes('signature of parent'))).toHaveLength(1);
  });

  test('switching the bus off on the Print tab removes it from the PDF', async ({ page }) => {
    await page.getByLabel(/Bus facility opted/).uncheck();
    await expect(page.getByRole('heading', { name: 'Bus facility' })).toHaveCount(0);

    await expect(page.getByRole('region', { name: 'Bus fee installments (3 per year)' })).toHaveCount(0);

    const text = pdfText(await downloadPdf(page));
    expect(text).not.toContain('bus facility');
    expect(text).not.toContain('bus fee installments'); // no bus installments without the bus
  });
});
