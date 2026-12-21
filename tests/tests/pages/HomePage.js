import { expect } from '@playwright/test';

/**
 * Page Object Model for the public home page.
 *
 * Keeps all locators in one place so the specs read like user stories
 * and a UI change only needs to be fixed here.
 * Locators prefer accessible roles / labels over CSS classes.
 */
export class HomePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // Header
    this.header = page.getByRole('banner');
    this.nav = page.getByRole('navigation');
    this.logoLink = this.header.getByRole('link', { name: /UDISE NO\. 27190117547/ });
    this.menuToggle = page.getByRole('button', { name: 'Toggle menu' });
    this.languageButton = this.nav.getByRole('button', {
      name: /Translate to Marathi|Switch to English/,
    });

    // Sections
    this.hero = page.locator('#home');
    this.heroTitle = page.getByRole('heading', { level: 1 });
    this.statsRegion = page.getByRole('region', { name: 'School achievements' });
    this.gallery = page.getByLabel('School photo gallery');
    this.contactSection = page.locator('#contact');
    this.footer = page.getByRole('contentinfo');
  }

  /** Open the home page and wait until the lazy-loaded sections are rendered. */
  async goto() {
    await this.page.goto('./');
    // About ... Contact are code-split (React.lazy). Contact is the last one to render.
    await expect(this.contactSection).toBeAttached({ timeout: 20 * 1000 });
  }

  /** A link inside the header navigation, matched by its exact visible name. */
  navLink(name) {
    return this.nav.getByRole('link', { name, exact: true });
  }

  /** A page section by its id, e.g. section('about') -> #about */
  section(id) {
    return this.page.locator(`#${id}`);
  }
}
