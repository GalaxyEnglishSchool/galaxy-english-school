import { test, expect } from '@playwright/test';

test.describe('HomepageUI Test', () => {
    test.describe.configure({ mode: 'serial' });

    let context;
    let page;
    let nav;

    test.beforeAll(async ({ browser }) => {
        context = await browser.newContext();
        page = await context.newPage();
        await page.goto('./');
        nav = page.getByRole('navigation');
    });

    test.afterAll(async () => {
        await context.close();
    });

    const navLinks = ['Home', 'About', 'Gallery', 'Academics', 'Achievements', 'Our Journey', 'Office Tools', 'Contact'];

    for (const name of navLinks) {
        test(`nav link "${name}" is visible`, async () => {
            await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
        });
    }

    /*test('hero section looks correct', async () => {
        const hero = page.locator('#home');   // <section id="home" class="hero">
    
        await expect(hero).toHaveScreenshot('hero.png', {
            animations: 'disabled',
            mask: [page.getByText("Hi! I'm Joy")],   // Joy popup lives inside the hero
            maxDiffPixelRatio: 0.02,
        });
    });*/
    
});