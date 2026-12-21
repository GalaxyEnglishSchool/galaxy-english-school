// Purpose: download the parent PDF (classwise fees + bus quote) and list where each text line sits
//          on every page, to check the bus rules do not collide with the pinned signature block.
// Triggered by: request to shorten the bus rules and put the fee increase first.
// Needs the dev server (npm run dev) on http://localhost:5173.
import fs from 'node:fs'
import zlib from 'node:zlib'
import { chromium } from '../tests/node_modules/@playwright/test/index.mjs'

const browser = await chromium.launch()
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } })
const page = await context.newPage()
await page.addInitScript(() => sessionStorage.setItem('ges-office-unlocked', '1'))
await page.goto('http://localhost:5173/galaxy-english-school/office?tab=bus')

const address = page.getByRole('textbox', { name: /^Student home address/ }).and(page.locator('input'))
await address.fill('MIT college')
await address.press('Enter')
await page.getByRole('dialog', { name: 'Confirm home address' }).getByRole('button', { name: 'Go' }).click()
await page.getByLabel('Road distance in kilometres').fill('5')

await page.getByRole('tablist', { name: 'Office tools' }).getByRole('tab', { name: 'Print / PDF' }).click()
await page.getByRole('tab', { name: 'Classwise fees (no assessment)' }).click()
await page.locator('.office-print__walkin-card').getByLabel('Student name').fill('Test Student')
await page.getByRole('button', { name: 'Update preview with classwise fees' }).click()

const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button', { name: 'Download PDF' }).click(),
])
const pdf = fs.readFileSync(await download.path())
fs.writeFileSync('.agent-scripts/bus-rules-check.pdf', pdf)
await browser.close()

const text = pdf.toString('latin1')
let pageNo = 0
for (const match of text.matchAll(/stream\r?\n/g)) {
  const start = match.index + match[0].length
  const end = text.indexOf('endstream', start)
  let content
  try {
    content = zlib.inflateSync(pdf.subarray(start, end)).toString('latin1')
  } catch {
    continue
  }
  if (!content.includes('BT')) continue
  pageNo += 1
  console.log(`--- page ${pageNo} (y in mm from the top; page is 297 high)`)
  for (const m of content.matchAll(/([\d.]+) ([\d.]+) Td\s*\((.*?)\) Tj/g)) {
    const yMm = 297 - Number(m[2]) / 2.83465
    if (pageNo === 3 || (pageNo === 2 && yMm > 180)) console.log(yMm.toFixed(1).padStart(6), m[3].slice(0, 70))
  }
}

