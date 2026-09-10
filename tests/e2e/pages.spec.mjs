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
      // NOT followed. Hugo writes an alias as a meta-refresh to an ABSOLUTE
      // url built from baseURL — https://payara.org/… — which is right on the
      // deploy and unreachable here, because the config switches DNS off for
      // everything but localhost. Following it failed with
      // ERR_NAME_NOT_RESOLVED, which says nothing about the alias.
      //
      // So read the target and check it, then ask the local server for the
      // same path. That is the actual claim: the old URL still points at a
      // page that exists.
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);

      const target = await page.locator('meta[http-equiv="refresh" i]').getAttribute('content');
      expect(target, `/${path} has no refresh target`).toBeTruthy();

      const url = new URL(target.replace(/^\s*\d+\s*;\s*url=/i, '').trim());
      expect(url.pathname, `/${path} redirects to itself`)
        .not.toBe(new URL(path, baseURL).pathname);

      const landing = await page.request.get(new URL(url.pathname, baseURL).origin + url.pathname);
      expect(landing.status(), `/${path} lands on ${url.pathname}`).toBe(200);
      expect(url.pathname).not.toContain('404');
    });
  }
});

test('404 page answers with a 404 and offers a way out', async ({ page }) => {
  const res = await page.goto('no-such-page/');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found/i);
  await expect(page.locator('main a[href*="downloads"]').first()).toBeVisible();
});
