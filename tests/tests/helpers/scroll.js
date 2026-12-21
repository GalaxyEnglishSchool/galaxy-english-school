/**
 * Scroll from top to bottom in steps so lazy-loaded images, IntersectionObserver
 * animations and code-split sections all get a chance to load, then go back to the top.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number} [step] pixels per scroll step
 */
export async function scrollThroughPage(page, step = 600) {
  await page.evaluate(async (stepPx) => {
    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += stepPx) {
      window.scrollTo(0, y);
      await pause(120);
    }
    window.scrollTo(0, 0);
  }, step);
}
