/**
 * Artwork. Two things here are invisible on the page and break quietly: the
 * social card a shared link shows, and Hugo's processed image URLs, which are
 * content-hashed — so a source file that is moved or renamed leaves a tag
 * pointing at a hash that no longer exists.
 */
import { test, expect, pages } from './fixtures.mjs';

test('every page declares a social card that actually exists', async ({ page }) => {
  // Checked on every page, not a sample: the image is resolved per page (its
  // own `image`, then the release artwork, then the site default), so each
  // branch of that resolution needs to have produced a real file.
  for (const path of pages) {
    await page.goto(path);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(og, `${path} has no og:image`).toBeTruthy();

    // og:image has to be absolute for a scraper to use it, so it points at
    // payara.org — which is not what is being tested and is unreachable from
    // here anyway (the config switches DNS off for everything but localhost).
    // Ask the local server for the same path instead. Taking the origin from
    // the current page keeps this right for a project-site build, where the
    // path carries a base prefix the server also serves under.
    const local = new URL(new URL(og).pathname, new URL(page.url()).origin);
    const res = await page.request.get(local.toString());
    expect(res.status(), `${path} og:image is ${res.status()} — ${og}`).toBe(200);

    // The size every platform reads. A card at the wrong ratio is cropped by
    // whoever renders it, usually through the logo.
    expect(await page.locator('meta[property="og:image:width"]').getAttribute('content')).toBe('1200');
    expect(await page.locator('meta[property="og:image:height"]').getAttribute('content')).toBe('630');
  }
});

test('the blog lists the Foojay posts, none of them with an empty artwork slot', async ({ page }) => {
  await page.goto('blog/');
  // The listing is the Foojay Payara category (data/foojay.json): the posts
  // carry no artwork, so no row may reserve a slot for it.
  // The lead is the dark card, the rest are feed cards.
  expect(await page.locator('.card--feed, .card--dark').count()).toBeGreaterThan(10);
  await expect(page.locator('.card--feed img, .card--dark img')).toHaveCount(0);

  // Every row leaves the site, so every link has to say so.
  for (const link of await page.locator(':is(.card--feed, .card--dark) :is(h2, h3) a').all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/foojay\.io\//);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
});
