/**
 * The table of contents marks the section being read. It is driven by scroll
 * position, so nothing about it is visible in the built HTML.
 */
import { test, expect, pages } from './fixtures.mjs';

test.describe('table of contents', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the row of in-page links is checked once, on the desktop project');

  test('the marked entry follows the scroll', async ({ page }) => {
    await page.goto('about/');

    const toc = page.locator('.toc');
    await expect(toc).toBeVisible();
    // Retrying, like every other count in this suite: the TOC is
    // server-rendered so this one is not a race, but keeping one rule means
    // nobody has to work out which counts are safe.
    await expect(toc.locator('a').nth(3)).toBeAttached();

    // At the top, the first section is the one being read.
    await expect(toc.locator('a[aria-current]')).toHaveText(/The Community Project/);

    // Put a heading well down the page just above the reading line — a third
    // of the way down the viewport — and the mark should move to it.
    //
    // scrollIntoViewIfNeeded is wrong for this: it scrolls the minimum needed,
    // which left the heading near the BOTTOM of the viewport, below the
    // reading line. The mark then sat on the previous section, which is
    // correct behaviour and looked like a bug.
    await page.evaluate(() => {
      const h = document.getElementById('the-payara-foundation');
      // Just above the reading line, so the section after it is still below the line however short this one is.
      const line = window.innerHeight / 3;
      window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - (line - 10), behavior: 'instant' });
    });
    await expect(toc.locator('a[aria-current]')).toHaveText(/^The Payara Foundation$/i);

    // Exactly one entry is ever marked.
    await expect(toc.locator('a[aria-current]')).toHaveCount(1);

    // At the very bottom the last section wins, even though its heading is
    // only just above the reading line.
    await page.keyboard.press('End');
    await expect(toc.locator('a[aria-current]')).toHaveText(/This website/i);
  });

  test('a page gets one when its content has three sections, and the section pages always do',
    async ({ page }) => {
      // The rule, checked against the pages it applies to. /about/ has five
      // content sections and gets one.
      await page.goto('about/');
      await expect(page.locator('.toc'), '/about/ should have a TOC').toBeVisible();

      // The azul structure gives /runtimes/ and /downloads/ the same row of
      // in-page links under the head (layouts/_partials/subnav.html), built
      // from their own headings, so both have one too.
      for (const path of ['runtimes/', 'downloads/']) {
        await page.goto(path);
        await expect(page.locator('.toc'), `${path} should have the row of in-page links`).toHaveCount(1);
      }
    });

  test('the TOC script is loaded on exactly the pages that render one',
    async ({ page }) => {
      // The invariant rather than one example. baseof.html and the layouts ask
      // the same partial, but a layout that renders no TOC while its content
      // has three sections still pulled the script in — which is how
      // /get-started/ ended up loading it with nothing to drive.
      for (const path of pages) {
        await page.goto(path);
        const hasToc = (await page.locator('.toc').count()) > 0;
        const hasScript = (await page.locator('script[src]').evaluateAll(
          (els) => els.map((e) => e.getAttribute('src')))).some((s) => s.includes('toc'));
        expect(hasScript, `/${path} — TOC ${hasToc ? 'rendered' : 'absent'} ` +
          `but script ${hasScript ? 'loaded' : 'absent'}`).toBe(hasToc);
      }
    });
});
