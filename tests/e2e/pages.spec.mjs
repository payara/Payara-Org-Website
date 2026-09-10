/**
 * Every built page, in the browser. Static analysis can tell you a file exists;
 * only a browser can tell you the page works — and on this site the ways it can
 * fail all look like a 200 with a full-looking page.
 */
import { test, expect, pages, aliases, horizontalOverflow } from './fixtures.mjs';

test.describe('every page', () => {
  for (const path of pages) {
    test(`/${path} renders`, async ({ page, problems }) => {
      const res = await page.goto(path, { waitUntil: 'load' });
      expect(res?.status(), 'HTTP status').toBe(200);

      // One h1, always. Two is a document outline nobody can navigate, none is
      // a page with no subject.
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page).toHaveTitle(/\S/);

      // The header and footer are on every page; if either is missing, a
      // template broke rather than the content.
      await expect(page.locator('header.masthead')).toBeVisible();
      await expect(page.locator('footer.footer')).toBeVisible();

      // The stylesheet is fingerprinted, so a stale reference shows up as an
      // unstyled page rather than an error. Check it actually applied.
      const styled = await page.evaluate(() =>
        getComputedStyle(document.body).backgroundColor);
      expect(styled, 'body background from the stylesheet').not.toBe('rgba(0, 0, 0, 0)');

      expect(await horizontalOverflow(page), 'sideways scroll').toBeLessThanOrEqual(1);
      expect(problems, 'console and network errors').toEqual([]);
    });
  }
});

test.describe('aliases', () => {
  for (const path of aliases) {
    test(`/${path} redirects`, async ({ page, baseURL }) => {
      const from = new URL(path, baseURL).pathname;
      await page.goto(path);
      // A meta-refresh alias lands somewhere else, and that somewhere must be
      // a real page rather than the 404.
      //
      // Compared as whole paths, not suffixes: /documentation/ redirects to
      // /get-started/documentation/, which still ENDS WITH the alias — so a
      // suffix test waited for a change that had already happened.
      await page.waitForURL((u) => u.pathname !== from, { timeout: 10_000 });
      await expect(page.locator('h1')).toHaveCount(1);
      expect(page.url()).not.toContain('404');
    });
  }
});

test('404 page answers with a 404 and offers a way out', async ({ page }) => {
  const res = await page.goto('no-such-page/');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found/i);
  await expect(page.locator('main a[href*="downloads"]').first()).toBeVisible();
});
