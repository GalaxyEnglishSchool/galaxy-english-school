import { test, expect } from '../fixtures/base.js';

test.describe('Hero', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('page has the correct title', { tag: '@smoke' }, async ({ page }) => {
    await expect(page).toHaveTitle(
      /Galaxy English School — Play Group to 12th \| Chh\. Sambhajinagar/,
    );
  });

  test('shows the school name, board and admission badge', { tag: '@smoke' }, async ({ homePage }) => {
    await expect(homePage.heroTitle).toHaveText(/Welcome to\s+Galaxy English School/);
    await expect(
      homePage.hero.getByText('Admissions Open · Play Group to 12th Standard'),
    ).toBeVisible();
    await expect(
      homePage.hero.getByText('Maharashtra State Board · Chh. Sambhajinagar, Maharashtra'),
    ).toBeVisible();
  });

  test('hero image is visible and actually loaded', async ({ homePage }) => {
    const image = homePage.hero.getByRole('img', { name: /campus building/ });
    await expect(image).toBeVisible();
    // naturalWidth is 0 for a broken image
    await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test('"Apply for Admission" jumps to the contact section', async ({ homePage, page }) => {
    await homePage.hero.getByRole('link', { name: 'Apply for Admission' }).click();

    await expect(page).toHaveURL(/#contact$/);
    await expect(page.getByRole('heading', { name: 'Enquire about admission' })).toBeInViewport();
  });

  test('"View Academics" jumps to the academics section', async ({ homePage, page }) => {
    await homePage.hero.getByRole('link', { name: 'View Academics' }).click();

    await expect(page).toHaveURL(/#courses$/);
    await expect(homePage.section('courses')).toBeInViewport();
  });
});

test.describe('Stats counters', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('counters animate up to their final values when scrolled into view', async ({ homePage }) => {
    // The numbers only start counting once the section is on screen (IntersectionObserver).
    await homePage.statsRegion.scrollIntoViewIfNeeded();

    const expected = {
      'Years of Legacy': '18+',
      'Students Trained': '2,000',
      'Expert Teachers': '25+',
      'Modern Facilities': '10+',
    };

    for (const [label, value] of Object.entries(expected)) {
      const item = homePage.statsRegion.locator('.stats__item').filter({ hasText: label });
      await expect(item.locator('.stats__value'), `${label} counter`).toHaveText(value);
    }
  });
});

test.describe('About', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('lists the four school highlights', async ({ homePage }) => {
    const highlights = homePage.section('about').getByRole('listitem');
    await expect(highlights).toHaveCount(4);
    await expect(highlights).toContainText([
      'Maharashtra State Board curriculum',
      'Play Group to 12th Standard',
      'Government affiliated since 2008',
      'Holistic development',
    ]);
  });

  test('"Read full story" expands and collapses the story', async ({ homePage }) => {
    const about = homePage.section('about');
    const closingLine = about.getByText('Nurturing Young Minds, Building Bright Futures Since 2008.');

    await expect(closingLine).toBeHidden();

    await about.getByRole('button', { name: /Read full story/ }).click();
    await expect(closingLine).toBeVisible();

    await about.getByRole('button', { name: /Show less/ }).click();
    await expect(closingLine).toBeHidden();
    await expect(about.getByRole('button', { name: /Read full story/ })).toBeVisible();
  });
});

test.describe('Gallery', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('renders many photos and every photo has alt text', async ({ homePage }) => {
    await expect(homePage.section('gallery').getByRole('heading', { name: 'See our school in action' })).toBeVisible();

    // Photos are loaded asynchronously, so poll until they appear.
    await expect.poll(() => homePage.gallery.getByRole('figure').count()).toBeGreaterThan(10);
    await expect(homePage.gallery.locator('img[alt=""]')).toHaveCount(0);
  });

  test('hovering the gallery pauses the auto-scrolling marquee', async ({ homePage }) => {
    await expect(homePage.gallery).toBeVisible();
    await homePage.gallery.hover();
    await expect(homePage.gallery).toHaveClass(/carousel--paused/);

    await homePage.page.mouse.move(0, 0);
    await expect(homePage.gallery).not.toHaveClass(/carousel--paused/);
  });
});

test.describe('Facilities and academics', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('lists all eight facilities', async ({ page }) => {
    const facilities = page.getByRole('list', { name: 'School facilities' });

    await expect(facilities.getByRole('listitem')).toHaveCount(8);
    await expect(facilities.getByRole('heading', { level: 3 })).toHaveText([
      'E-Learning',
      'NEET & JEE Foundation',
      'Sports & Physical Growth',
      'IQ & EQ Development',
      'Bus Facility',
      'Student Counseling',
      'CCTV Security',
      'Smart Classrooms',
    ]);
  });

  test('shows the three academic stages with SSC highlighted', async ({ page }) => {
    const programs = page.getByLabel('Academic programs');

    await expect(programs.getByRole('listitem')).toHaveCount(3);
    await expect(programs.getByRole('heading', { level: 3 })).toHaveText([
      'Play Group to Sr KG',
      'Std 1st to 10th',
      'Std 11th & 12th',
    ]);
    await expect(programs.getByText('SSC', { exact: true })).toBeVisible();
  });
});

test.describe('Achievements', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
  });

  test('shows the SSC results headline and summary numbers', async ({ homePage }) => {
    const section = homePage.section('achievements');

    await expect(section.getByRole('heading', { name: 'SSC results — Std 10 State Board', level: 2 })).toBeVisible();
    await expect(section.getByText('Pass rate (2018–26)')).toBeVisible();
    await expect(section.getByText('Students at 90% & above')).toBeVisible();
  });

  test('"Achievers featured" matches the number of achiever cards', async ({ homePage }) => {
    const section = homePage.section('achievements');
    const featuredValue = section
      .locator('.achievements__highlight')
      .filter({ hasText: 'Achievers featured' })
      .locator('.achievements__highlight-value');

    const featured = Number(await featuredValue.textContent());
    expect(featured).toBeGreaterThan(0);
    await expect(section.locator('article.achievements__card')).toHaveCount(featured);
  });

  test('achievers are ranked from the highest percentage to the lowest', async ({ homePage }) => {
    const section = homePage.section('achievements');
    await expect(section.getByRole('heading', { level: 3 }).first()).toBeVisible();

    const headings = await section.getByRole('heading', { level: 3 }).allTextContents();
    const percentages = headings.map(Number.parseFloat).filter((value) => !Number.isNaN(value));

    expect(percentages.length).toBeGreaterThan(10);
    expect(percentages).toEqual([...percentages].sort((a, b) => b - a));
  });
});

test.describe('Our Journey', () => {
  test('shows the three milestones in order', async ({ homePage, page }) => {
    await homePage.goto();
    const milestones = page.getByLabel('School journey milestones');

    await expect(milestones.getByRole('heading', { level: 3 })).toHaveText([
      'The Dream Takes Root',
      'Government Affiliation & Official Establishment',
      'First Student Transport Bus',
    ]);
    await expect(milestones.getByRole('blockquote')).toHaveCount(3);
  });
});

test.describe('Footer and badge', () => {
  test('footer shows the copyright year from the browser clock', async ({ homePage, page }) => {
    // Control time: Date now returns 2030 for this page, no matter when the test runs.
    await page.clock.setFixedTime(new Date('2030-06-15T10:00:00'));
    await homePage.goto();

    await expect(homePage.footer).toContainText('© 2030 Galaxy English School. All rights reserved.');
  });

  test('footer shows UDISE number and contact links', async ({ homePage }) => {
    await homePage.goto();

    await expect(homePage.footer).toContainText('UDISE 27190117547');
    await expect(homePage.footer.getByRole('link', { name: '+91 94208 11484' })).toHaveAttribute(
      'href',
      'tel:+91 94208 11484',
    );
    await expect(homePage.footer.getByRole('link', { name: /@gmail\.com$/ })).toHaveAttribute(
      'href',
      /^mailto:/,
    );
  });

  test('"18 years of excellence" badge is displayed', async ({ homePage, page }) => {
    await homePage.goto();

    const badge = page.getByRole('complementary', { name: '18 years of excellence' });
    await expect(badge).toBeVisible();
    await expect(badge.getByRole('img', { name: '18 Years of Excellence' })).toBeVisible();
  });
});
