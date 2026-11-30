/**
 * The header. Everything here is JavaScript-assisted or CSS-state-dependent,
 * so none of it can be checked by looking at the HTML.
 */
import { test, expect } from './fixtures.mjs';

test.describe('desktop header', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the bar is a drawer on mobile');

  test('the item for the current page is marked', async ({ page }) => {
    for (const [path, name] of [['downloads/', 'Downloads'], ['runtimes/', 'Runtimes'],
                                ['blog/', 'Blog'], ['about/', 'About']]) {
      await page.goto(path);
      await expect(page.locator('.masthead__list a[aria-current="page"]'), path).toHaveText(name);
    }
  });

  test('Documentation leaves the site and says so', async ({ page }) => {
    await page.goto('');
    const docs = page.locator('.masthead__list a', { hasText: 'Documentation' });
    await expect(docs).toHaveAttribute('href', /^https:\/\/docs\.azul\.com\//);
    await expect(docs).toHaveAttribute('target', '_blank');
    await expect(docs).toHaveAttribute('rel', /noopener/);
    // The icon says it leaves the site, and it is the last page item in the
    // menu. The GitHub icon and the latest-version pill sit after it and are
    // not pages.
    await expect(docs.locator('svg')).toHaveCount(1);
    await expect(page.locator('.masthead__list .nav-item:not(.nav-item--version):not(.nav-item--github) a').last())
      .toHaveText(/Documentation/);
  });
});

test.describe('mobile header', () => {
  test.skip(({ isMobile }) => !isMobile, 'the drawer only exists on narrow screens');

  test('the drawer opens and lists every top-level page', async ({ page }) => {
    await page.goto('');
    const nav = page.locator('#site-nav');
    const toggle = page.locator('.nav-toggle');

    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    for (const name of ['Downloads', 'Runtimes', 'Blog', 'About', 'Documentation']) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }
  });
});

test.describe('breadcrumbs', () => {
  test('a page shows its trail, and home shows none', async ({ page }) => {
    await page.goto('runtimes/');
    const crumbs = page.locator('.crumbs a, .crumbs [aria-current]');
    await expect(crumbs).toHaveText(['Home', 'Runtimes']);
    // Every step but the last is a link that goes somewhere.
    for (const href of await page.locator('.crumbs a').evaluateAll(
      (els) => els.map((e) => e.getAttribute('href')))) {
      expect(href).toBeTruthy();
    }

    await page.goto('');
    await expect(page.locator('.crumbs')).toHaveCount(0);
  });

  test('the blog page shows Home, then Blog', async ({ page }) => {
    await page.goto('blog/');
    const labels = await page.locator('.crumbs a, .crumbs [aria-current]').allInnerTexts();
    expect(labels).toEqual(['Home', 'Blog']);
  });
});

test.describe('menu coverage', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the same menu, checked once');

  test('every destination a reader would scan for is reachable from the menu',
    async ({ page }) => {
      // The site has five pages and the menu has to reach all of them, plus
      // the documentation, which lives on docs.azul.com.
      await page.goto('');
      const hrefs = await page.locator('.masthead__list a').evaluateAll(
        (els) => els.map((e) => e.getAttribute('href')));

      for (const path of ['/downloads/', '/runtimes/', '/blog/', '/about/']) {
        expect(hrefs.some((h) => h && h.endsWith(path)),
          `${path} is not in the main menu`).toBe(true);
      }
      expect(hrefs.some((h) => h && h.startsWith('https://docs.azul.com/')),
        'documentation is not in the main menu').toBe(true);
    });

  test('every menu link resolves', async ({ page }) => {
    await page.goto('');
    const hrefs = await page.locator('.masthead__list a').evaluateAll(
      (els) => els.map((e) => e.getAttribute('href')).filter((h) => h && !h.startsWith('http')));

    for (const href of [...new Set(hrefs)]) {
      const res = await page.request.get(href);
      expect(res.status(), `menu link ${href}`).toBe(200);
    }
  });
});

test.describe('theme switch', () => {
  test('the button turns the page dark and back, says what a press does, and the choice holds', async ({ page, isMobile }) => {
    await page.goto('');
    const html = page.locator('html');
    const button = page.locator('[data-theme-toggle]');
    const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    // On a narrow screen the button is an item of the drawer.
    const reach = async () => { if (isMobile) await page.locator('.nav-toggle').click(); };

    await reach();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(button).toHaveAccessibleName('Switch to dark theme');
    const light = await ground();

    await button.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(button).toHaveAccessibleName('Switch to light theme');
    expect(await ground(), 'the dark theme is on').not.toBe(light);

    // The next page opens in the theme that was picked, before anything is pressed.
    await page.goto('downloads/');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    expect(await ground()).not.toBe(light);

    await reach();
    await button.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    expect(await ground()).toBe(light);
  });

  test('a first visit follows the system, and a choice made with the button wins over it', async ({ page, isMobile }) => {
    const html = page.locator('html');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('');
    await expect(html, 'the system asks for dark').toHaveAttribute('data-theme', 'dark');

    if (isMobile) await page.locator('.nav-toggle').click();
    await page.locator('[data-theme-toggle]').click();
    await expect(html).toHaveAttribute('data-theme', 'light');

    // The choice holds on the next page, though the system still asks for dark.
    await page.goto('downloads/');
    await expect(html).toHaveAttribute('data-theme', 'light');

    // With no choice, the page follows the system when it changes.
    await page.evaluate(() => localStorage.removeItem('payara-theme'));
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');
  });

  test('the button shows the icon of the mode it switches to', async ({ page, isMobile }) => {
    await page.goto('');
    if (isMobile) await page.locator('.nav-toggle').click();
    const button = page.locator('[data-theme-toggle]');
    await expect(button.locator('.theme-toggle__to-dark')).toBeVisible();
    await expect(button.locator('.theme-toggle__to-light')).toBeHidden();
    await button.click();
    await expect(button.locator('.theme-toggle__to-light')).toBeVisible();
    await expect(button.locator('.theme-toggle__to-dark')).toBeHidden();
  });
});
