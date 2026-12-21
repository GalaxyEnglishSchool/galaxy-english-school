/**
 * Page Object Model for the staff-only Office portal (/office).
 */
export class OfficePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // Password gate
    this.gateHeading = page.getByRole('heading', { name: 'Office access' });
    this.passwordInput = page.getByLabel('Password');
    this.unlockButton = page.getByRole('button', { name: 'Unlock office tools' });
    this.errorAlert = page.getByRole('alert');

    // Header + tools (visible only after the gate is unlocked)
    this.backLink = page.getByRole('link', { name: /Back to website/ });
    this.toolTabs = page.getByRole('tablist', { name: 'Office tools' });
  }

  /** @param {string} [tab] optional ?tab= value: admission | bus | print | analytics */
  async goto(tab) {
    await this.page.goto(tab ? `office?tab=${tab}` : 'office');
  }

  async unlockWith(password) {
    await this.passwordInput.fill(password);
    await this.unlockButton.click();
  }

  tab(name) {
    return this.toolTabs.getByRole('tab', { name });
  }
}
