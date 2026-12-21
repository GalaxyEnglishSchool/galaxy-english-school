import fs from 'node:fs';
import zlib from 'node:zlib';
import { test, expect } from '../fixtures/base.js';

// Key the app uses to remember an unlocked office session (see src/utils/officeAuth.js).
const OFFICE_SESSION_KEY = 'ges-office-unlocked';

/** The drawing instructions of every PDF page (the zlib-compressed content streams). */
function pageContentStreams(pdf) {
  const streams = [];
  const text = pdf.toString('latin1');
  for (const match of text.matchAll(/stream\r?\n/g)) {
    const start = match.index + match[0].length;
    const end = text.indexOf('endstream', start);
    try {
      const content = zlib.inflateSync(pdf.subarray(start, end)).toString('latin1');
      if (content.includes('BT')) streams.push(content); // pages contain text, images do not
    } catch {
      // not a compressed stream (fonts, images ...)
    }
  }
  return streams;
}

test.describe('Print / PDF summary: school logo watermark', () => {
  test.beforeEach(async ({ officePage, page }) => {
    await page.addInitScript((key) => sessionStorage.setItem(key, '1'), OFFICE_SESSION_KEY);
    await officePage.goto('print');

    // Classwise fees need no assessment, so the PDF can be made straight away
    await page.getByRole('tab', { name: 'Classwise fees (no assessment)' }).click();
    // (the Assessment tab stays mounted in the background and has a field with the same name)
    await page.locator('.office-print__walkin-card').getByLabel('Student name').fill('Test Student');
    await page.getByRole('button', { name: 'Update preview with classwise fees' }).click();
  });

  test('the faded logo is drawn first on every page, so it sits behind the text', async ({ page }) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);

    const pdf = fs.readFileSync(await download.path());
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');

    const pages = pageContentStreams(pdf);
    expect(pages.length, 'the summary has two or more pages').toBeGreaterThanOrEqual(2);

    pages.forEach((content, index) => {
      const firstText = content.indexOf('BT');
      const imagesBeforeText = (content.slice(0, firstText).match(/\/I\d+ Do/g) ?? []).length;
      // Page 1 also draws the header logo, so it has the watermark plus that logo before any text
      const expected = index === 0 ? 2 : 1;
      expect(imagesBeforeText, `page ${index + 1}: images drawn before the first text`).toBeGreaterThanOrEqual(expected);
    });

    // The watermark is a transparent PNG, which a PDF stores with a soft mask
    expect(pdf.toString('latin1')).toContain('/SMask');
  });
});
