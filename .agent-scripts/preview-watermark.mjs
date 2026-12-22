// Purpose: render the PDF watermark over a sample A4 page so it can be checked by eye.
// Triggered by: request to add a blurred school logo background to the Print / PDF summary.
// Needs the dev server (npm run dev) on http://localhost:5173.
import { chromium } from '../tests/node_modules/@playwright/test/index.mjs'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } }) // A4 at 96 dpi
await page.goto('http://localhost:5173/galaxy-english-school/')

await page.evaluate(async () => {
  const pdf = await import('/galaxy-english-school/src/utils/parentSummaryPdf.js')
  const logo = (await import('/galaxy-english-school/src/assets/school.png')).default
  const watermark = await pdf.buildWatermarkImage(logo)

  document.body.innerHTML = `
    <div style="position:relative;width:794px;height:1123px;background:#fff;font-family:Helvetica,Arial,sans-serif;overflow:hidden">
      <img src="${watermark.dataUrl}" style="position:absolute;left:50%;top:50%;width:${(125 / 210) * 794}px;transform:translate(-50%,-50%)">
      <div style="position:relative;padding:38px">
        <div style="background:#0f2744;color:#fff;font-size:11px;padding:4px 8px;font-weight:700">SCHOOL FEES (2026-27)</div>
        <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:12px">
          ${Array.from({ length: 14 }, (_, i) => `<tr><td style="border:1px solid #999;padding:6px">Fee item ${i + 1}</td><td style="border:1px solid #999;padding:6px;text-align:right">Rs. ${(i + 1) * 1500}</td></tr>`).join('')}
        </table>
        <p style="font-size:12px;margin-top:16px">Estimate only - subject to school confirmation. Official receipt required for all payments.</p>
      </div>
    </div>`
  document.body.style.margin = '0'
})

await page.waitForTimeout(500)
await page.screenshot({ path: '.agent-scripts/watermark-preview.png' })
await browser.close()
console.log('saved .agent-scripts/watermark-preview.png')
