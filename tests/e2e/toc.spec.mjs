/**
 * The table of contents marks the section being read. It is driven by scroll
 * position, so nothing about it is visible in the built HTML.
 */
import { test, expect, pages } from './fixtures.mjs';

test.describe('table of contents', () => {
  test.skip(({ isMobile }) => !!isMobile, 'the sidebar is stacked below 62rem');

  test('the marked entry follows the scroll', async ({ page }) => {
    await page.goto('get-started/payara-server/');

    const toc = page.locator('.toc');
    await expect(toc).toBeVisible();
    // Retrying, like every other count in this suite: the TOC is
    // server-rendered so this one is not a race, but keeping one rule means
    // nobody has to work out which counts are safe.
    await expect(toc.locator('a').nth(3)).toBeAttached();

    // At the top, the first section is the one being read.
    await expect(toc.locator('a[aria-current]')).toHaveText(/Before you start/);

    // Put a heading well down the page just above the reading line — a third
    // of the way down the viewport — and the mark should move to it.
    //
    // scrollIntoViewIfNeeded is wrong for this: it scrolls the minimum needed,
    // which left the heading near the BOTTOM of the viewport, below the
    // reading line. The mark then sat on the previous section, which is
    // correct behaviour and looked like a bug.
    await page.evaluate(() => {
      const h = document.getElementById('5-add-a-database-connection');
      window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - 100, behavior: 'instant' });
    });
    await expect(toc.locator('a[aria-current]')).toHaveText(/database connection/i);

    // Exactly one entry is ever marked.
    await expect(toc.locator('a[aria-current]')).toHaveCount(1);

    // At the very bottom the last section wins, even though its heading is
    // only just above the reading line.
    await page.keyboard.press('End');
    await expect(toc.locator('a[aria-current]')).toHaveText(/Where to go next/i);
  });

  test('a page gets one when its content has three sections, and not before',
    async ({ page }) => {
      // The rule, checked against the pages that made it necessary. Both of
      // these have four content sections and used to have no way to navigate
      // them, because the table of contents was a front-matter flag somebody
      // had to remember.
      for (const path of ['downloads/maven/', 'downloads/docker/']) {
        await page.goto(path);
        await expect(page.locator('.toc'), `${path} should have a TOC`).toBeVisible();
      }

      // Two content sections is below the threshold — a two-item sidebar costs
      // more attention than it saves. /community/ has plenty of headings in
      // its TEMPLATE, which is exactly why the rule counts only .Content.
      for (const path of ['community/meetups/', 'community/java-user-groups/']) {
        await page.goto(path);
        await expect(page.locator('.toc'), `${path} should not have a TOC`).toHaveCount(0);
      }

      // And front matter still wins: /runtimes/ has three sections and opts
      // out, because the page is mostly cards.
      await page.goto('runtimes/');
      await expect(page.locator('.toc')).toHaveCount(0);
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
