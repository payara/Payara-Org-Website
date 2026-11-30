# Browser checks

Playwright over the built `public/` directory. Static analysis can tell you a
file exists; only a browser can tell you the page works — and on this site
every way it can fail looks like a 200 with a full-looking page:

- **The menus** are CSS state plus a little JavaScript. A script that throws
  before wiring them leaves the mobile drawer permanently closed.
- **The table of contents** marks the section you are reading from scroll
  position, which is not in the HTML at all.
- **Responsive overflow** — a single element wider than the viewport makes the
  whole page scroll sideways on a phone, and nothing about the markup says so.

## Running it

```bash
./test.sh            # build, links, browser — the whole gate
./test.sh --fast     # same, minus the network half of the links check
```

Just the browser half, against a build you already have:

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

The first run needs `npx playwright install chromium`; without it every test
fails with "Executable doesn't exist", which looks alarming and is not a site
problem.

## How it is put together

| File | What it does |
| --- | --- |
| `site.mjs` | Where the build is and what path it is served at. Shared by the server, the config and discovery, so all three agree by construction. |
| `server.mjs` | The staging environment: `public/` on localhost, behaving like GitHub Pages specifically. |
| `discover.mjs` | The page list, walked out of the build rather than kept by hand. |
| `global-setup.mjs` | Writes that list once, before any worker exists. |
| `fixtures.mjs` | The page fixture with console and network errors collected. |
| `pages.spec.mjs` | Every page: status, one `h1`, a title, header and footer, the stylesheet applied, no sideways scroll, no console errors. Plus aliases and the 404. |
| `nav.spec.mjs` | The current page marked in the menu, external Documentation link, the mobile drawer, breadcrumbs, and every menu link resolving. |
| `consistency.spec.mjs` | The same element type computes to the same style on every page (headings, text, links, buttons per variant and size, cards, table cards, code blocks, tags, eyebrows, nav links); only IBM Plex Sans Variable (no fixed-width face, no fallback to one), no icon font or image icon; every new-tab link carries the hidden words; no sideways scroll at 1440 and 390, and none at 390 with the root font size doubled (200% text) on the five main pages. `CONSISTENCY_TABLE=1` prints the values. |
| `toc.spec.mjs` | The marked entry follows the scroll, exactly one at a time. |

Two projects: `desktop` at 1440×900 and `mobile` on an iPhone 13. Several tests
are `skip`ped in one or the other, because the header is a bar in one case and a
drawer in the other — those are different components, not the same component at
two sizes.

## Two decisions worth not undoing

**No retries.** The site makes no third-party request at all — fonts, icons and
the search index are local — so nothing here depends on the network, and a
failure that comes and goes is a real bug in the page rather than weather. A
retry would hide exactly the flake worth knowing about.

**DNS is switched off** for everything but localhost, in `launchOptions`. The
site should make no outbound request; this is what stops that being a claim. If
a page starts hotlinking a font or an analytics beacon, it fails here rather
than quietly working.

**The server is always launched, locally too.** `reuseExistingServer` is left
`false` on purpose: reusing a server left over from an earlier session means the
launch path — the thing CI actually does — is never exercised, so the first real
run of it is the one that breaks.

**Counts are retrying assertions, always.** `expect(await x.count())` takes a
snapshot; `expect(x).not.toHaveCount(0)` and `expect(x.nth(n)).toBeAttached()`
retry. The search results are hydrated one fragment-fetch at a time *after* the
status line is set, so a snapshot count there is a race — and it fired. Some
counts in this suite are over server-rendered markup and were never racy, but
one rule means nobody has to work out which is which.

## Link checking is separate

`tests/links.mjs` is a plain Node script, not a Playwright test, because it
needs the network and the browser tests are deliberately cut off from it.

```bash
node tests/links.mjs            # internal links, offline
node tests/links.mjs --remote   # plus every URL promised by data/
```

The `--remote` half exists because of a specific escape: a download button was
built by extrapolating `payara-ml-web` from `payara-ml`, and the real artifact
is `payara-web-ml`. The button was a valid-looking link to a 404, and no amount
of internal checking could have found it — only asking nexus could.
