/**
 * The header. Everything here is JavaScript-assisted or CSS-state-dependent,
 * so none of it can be checked by looking at the HTML.
 */
import { test, expect, ctaBox } from './fixtures.mjs';

test.describe('desktop header', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the bar is a drawer on mobile');

  test('sub-menu opens on click and on hover, and closes on Escape', async ({ page }) => {
    await page.goto('');
    const item = page.locator('.nav-item--sub', { has: page.getByRole('link', { name: 'Runtimes', exact: true }) });
    const panel = page.locator('#sub-runtimes');
    const toggle = item.locator('.nav-sub-toggle');

    await expect(panel).toBeHidden();

    await toggle.click();
    await expect(panel).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    // The overview is first, which is the only order that reads as a way in.
    await expect(panel.locator('a').first()).toHaveText('Overview');

    // Move the pointer off the item before testing Escape. Clicking leaves the
    // mouse on the toggle, and :hover legitimately holds the panel open — so
    // asserting from there would be testing the hover rule, not Escape. It
    // also checks the thing the click state exists for: the panel stays open
    // after the mouse leaves.
    await page.mouse.move(700, 500);
    await expect(panel).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // Hover is the mouse path and is CSS-only, so it has to be checked apart
    // from the button.
    await item.getByRole('link', { name: 'Runtimes', exact: true }).hover();
    await expect(panel).toBeVisible();
  });

  test('the parent stays lit while a sub-page is open', async ({ page }) => {
    await page.goto('runtimes/payara-micro/');
    const parent = page.locator('.masthead__list > .nav-item--sub > a', { hasText: 'Runtimes' });
    await expect(parent).toHaveAttribute('data-in-section', '');
    await expect(page.locator('#sub-runtimes a[aria-current="page"]'))
      .toHaveText('Payara Micro Community');
  });

  test('a blog post lights the Blog item, which owns no menu child', async ({ page }) => {
    await page.goto('blog/hello-world-in-one-jar/');
    await expect(page.locator('.masthead__list a[data-in-section]')).toHaveText('Blog');
  });

  test('opening search does not move the download button', async ({ page }) => {
    await page.goto('');
    const before = await ctaBox(page);

    await page.locator('.masthead__search [data-search-toggle]').click();
    const field = page.locator('.masthead__search input[type="search"]');
    await expect(field).toBeVisible();
    await expect(field).toBeFocused();

    // The regression this exists for: an inline field that grows wraps the
    // download button onto a second row, and a form stretched across the bar
    // covers the logo. Neither may happen again.
    expect(await ctaBox(page), 'header geometry while search is open').toEqual(before);
    await expect(page.locator('.masthead__logo')).toBeVisible();

    // The popover hangs below the bar rather than inside it.
    const geom = await page.evaluate(() => {
      const i = document.querySelector('.masthead__search input').getBoundingClientRect();
      const bar = document.querySelector('.masthead__inner').getBoundingClientRect();
      const tog = document.querySelector('.masthead__search [data-search-toggle]').getBoundingClientRect();
      return { below: Math.round(i.top - bar.bottom), rightOffset: Math.round(i.right - tog.right) };
    });
    expect(geom.below, 'gap below the bar').toBeGreaterThan(0);
    expect(geom.rightOffset, 'right edge aligned with the magnifier').toBe(0);

    // Escape clears and closes; a click away closes but keeps what was typed.
    await field.fill('clustering');
    await page.locator('.hero h1').click();
    await expect(field).toBeHidden();
    await page.locator('.masthead__search [data-search-toggle]').click();
    await expect(field).toHaveValue('clustering');
    await page.keyboard.press('Escape');
    await expect(field).toBeHidden();
    await page.locator('.masthead__search [data-search-toggle]').click();
    await expect(field).toHaveValue('');
  });
});

test.describe('mobile header', () => {
  test.skip(({ isMobile }) => !isMobile, 'the drawer only exists on narrow screens');

  test('the drawer opens with every sub-page shown and a search field', async ({ page }) => {
    await page.goto('');
    const nav = page.locator('#site-nav');
    const toggle = page.locator('.nav-toggle');

    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    // No fly-out to open on a phone: the sub-pages sit indented under their
    // parent, all of them, always.
    const subs = page.locator('.nav-sub');
    await expect(subs).toHaveCount(4);
    for (let i = 0; i < 4; i++) await expect(subs.nth(i)).toBeVisible();

    await expect(page.locator('.nav-item--drawer-search input')).toBeVisible();
  });

  test('the bar magnifier reaches the search page without script', async ({ page }) => {
    // It is a real submit, so this is the no-JavaScript path as well.
    await page.goto('');
    await page.locator('.masthead__search [data-search-toggle]').click();
    await page.waitForURL(/\/search\//);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/search/i);
  });
});

test.describe('breadcrumbs', () => {
  test('a nested page shows its real trail, and home shows none', async ({ page }) => {
    await page.goto('runtimes/payara-server/');
    const crumbs = page.locator('.crumbs a, .crumbs [aria-current]');
    await expect(crumbs).toHaveText(['Home', 'Runtimes', 'Payara Server']);
    // Every step but the last is a link that goes somewhere.
    for (const href of await page.locator('.crumbs a').evaluateAll(
      (els) => els.map((e) => e.getAttribute('href')))) {
      expect(href).toBeTruthy();
    }

    await page.goto('');
    await expect(page.locator('.crumbs')).toHaveCount(0);
  });

  test('a blog post skips the year directory, which has no page', async ({ page }) => {
    // content/blog/2026/ is a filing directory with `render: never`, so it has
    // no address — the trail has to step over it rather than link to nothing.
    await page.goto('blog/hello-world-in-one-jar/');
    const labels = await page.locator('.crumbs a, .crumbs [aria-current]').allInnerTexts();
    expect(labels.slice(0, 2)).toEqual(['Home', 'Blog']);
    expect(labels.join(' ')).not.toMatch(/2026/);
  });
});

test.describe('menu coverage', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the same menu, checked once');

  test('every destination a reader would scan for is reachable from the menu',
    async ({ page }) => {
      // Reachable from the menu, at any level — /documentation/ is a child of
      // Get started, not a top-level item, because the nav already carries six
      // groups. It shipped with no menu entry at all: a footer link and a
      // couple of cards, on a site whose readers are developers, for whom
      // documentation is one of the first things they look for.
      await page.goto('');
      const hrefs = await page.locator('.masthead__list a').evaluateAll(
        (els) => els.map((e) => e.getAttribute('href')));

      for (const path of ['/downloads/', '/runtimes/', '/get-started/',
                          '/get-started/documentation/', '/releases/',
                          '/community/', '/blog/']) {
        expect(hrefs.some((h) => h && h.endsWith(path)),
          `${path} is not in the main menu`).toBe(true);
      }
    });

  test('every menu link resolves', async ({ page }) => {
    await page.goto('');
    const hrefs = await page.locator('.masthead__list a').evaluateAll(
      (els) => els.map((e) => e.getAttribute('href')).filter((h) => h && !h.startsWith('http')));

    // Deduplicated: a parent and the child that repeats it share a URL.
    for (const href of [...new Set(hrefs)]) {
      const res = await page.request.get(href);
      expect(res.status(), `menu link ${href}`).toBe(200);
    }
  });
});
