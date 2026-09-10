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

// Every artwork check scrolls the image into view before asking whether it
// loaded. All of these carry loading="lazy", and an unloaded lazy image has
// naturalWidth 0 — which is correct behaviour, not a broken file. Today each
// one happens to sit near the top of its page; the day one moves below the
// fold, the assertion would start failing on a perfectly good image.
async function loaded(locator) {
  await locator.scrollIntoViewIfNeeded();
  await expect(locator).toBeVisible();
  await locator.evaluate((img) => img.complete || new Promise((r) => {
    img.addEventListener('load', r, { once: true });
    img.addEventListener('error', r, { once: true });
  }));
  return locator.evaluate((img) => img.naturalWidth);
}

test('the release announcement art is on the pages about the release', async ({ page }) => {
  await page.goto('downloads/');
  const art = page.locator('.release-art');
  await expect(art).toBeVisible();
  // A decorative image with no alt is fine; this one carries the release name,
  // so it has to say it.
  await expect(art).toHaveAttribute('alt', /new release/i);
  expect(await loaded(art)).toBeGreaterThan(0);
});

test('a post with artwork shows it, and one without renders no empty slot', async ({ page }) => {
  await page.goto('blog/payara-community-7-2026-8/');
  const art = page.locator('.post-art img');
  expect(await loaded(art)).toBeGreaterThan(0);
  // Decorative: the headline above it already says what it says.
  await expect(art).toHaveAttribute('alt', '');

  await page.goto('blog/hello-world-in-one-jar/');
  await expect(page.locator('.post-art')).toHaveCount(0);

  await page.goto('blog/');
  // One of the three posts has artwork, so exactly one row gets a thumbnail.
  await expect(page.locator('.post-item--art')).toHaveCount(1);
  const thumb = page.locator('.post-item__art img');
  await expect(thumb).toHaveCount(1);
  expect(await loaded(thumb), 'listing thumbnail').toBeGreaterThan(0);
});

test('page artwork loads on the pages that name it', async ({ page }) => {
  for (const path of ['downloads/docker/', 'get-started/docker/']) {
    await page.goto(path);
    const art = page.locator('.page-art img');
    expect(await loaded(art), `${path} loaded`).toBeGreaterThan(0);
  }
});
