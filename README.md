# Sources for the payara.org website

A Hugo site for the Payara Community project on payara.org, built to be maintained by editing data files rather than
templates.

## Run it

```bash
hugo server
```

Then open <http://localhost:1313>. Hugo **extended** is not required; the site
uses plain CSS rather than Sass.

```bash
hugo --gc --minify      # production build into public/
```

## Deployment

`.github/workflows/hugo.yml` builds on every push to `main`, runs the link
checks and the browser checks, and publishes to GitHub Pages. The workflow passes `--baseURL` from the Pages configuration, so
a project-site preview at `https://<user>.github.io/payara.org/` and the
eventual `https://payara.org/` both resolve without editing `hugo.toml`.

To turn it on: **Settings → Pages → Build and deployment → Source: GitHub
Actions.**

## Release day

Everything that changes on release day lives in one file, `data/releases.yaml`.
No template edits.

Copy the top block under `releases:` (the list is newest first), set `version`, `sortKey`, `month`,
`date`, `headline`, `summary`, `blogPost`, `artwork` and `counts` (count the
entries in each section of the new release notes), and check `javaVersions`,
`dockerJdk` and `certified`. The entry with the highest `sortKey` is the current
release. Everything else is derived from it: every download link (artifact paths
carry the literal string `VERSION`), the "Get" button, the release-notes link,
the release rail on the home page, which links each release to its notes on docs.azul.com. Older entries only
need `version`, `sortKey`, `month`, `specs`, `highlight` and `counts`.

The same file holds the shared settings that are not per release: the artifact
list (`base`, `groups`), the Payara Maven plugin version and the Jakarta EE API
version.

In content, never hard-code a version:

```markdown
Payara Micro {{< release >}} runs on {{< release java >}}.
Pull `payara/micro:{{< release >}}-{{< release docker >}}`.
```

`{{< release >}}` takes an optional argument: `date`, `java`, `docker`,
`plugin`, `api`.

## Links and documentation

**`data/links.yaml`** holds the shared outbound links: GitHub, Issues,
Discussions, Stack Overflow, social, docs, Azul Payara, supported platforms, the
release notes URL pattern, Docker Hub, Nexus and the older releases. Layouts and
content never carry one of these typed by hand:

```markdown
[Docker Hub]({{% link "dockerHub" %}})
```

An unknown key fails the build. The sections of the reference documentation
(`data/docs.yaml`) feed the documentation tiles on the home page and the links
on the Runtimes page; an unknown `docs` key there simply renders no link.

## The blog feed

`/blog` lists the articles of the [Foojay Payara category](https://foojay.io/today/category/payara/)
The articles live in `data/foojay.json`. The
category feed (`https://foojay.io/today/category/payara/index.xml`) only holds the
newest 30, so `scripts/GetFoojayPosts.java` merges new posts into that file
instead of replacing it.
`.github/workflows/foojay-feed.yml` runs it daily, commits the file when it
changed and starts a site build. To run it by hand: `jbang scripts/GetFoojayPosts.java`.

## Other data files

| File | What it drives |
| --- | --- |
| `data/releases.yaml` | Every release: current release, download buttons and the rail |
| `data/docs.yaml` | The documentation tiles on the home page and the docs links on Runtimes, paths verified against the docs sitemap |
| `data/links.yaml` | Shared outbound links, and the GitHub Discussions switch |
| `data/redirects.yaml` | Where every page of the old 26-page site now goes (see Redirects) |
| `data/foojay.json` | The Foojay articles on `/blog`, maintained by `scripts/GetFoojayPosts.java` |
| `data/runtimes.yaml` | The two runtime cards: Runtimes page, Home "Server or Micro?", and the `id` that picks each logo |
| `data/community.yaml` | The four Community tiles on Home (each points at a key of `data/links.yaml`) |
| `data/compare.yaml` | The two columns "Community for building. Azul Payara for running." on Home |
| `data/home.yaml` | The label, heading and intro line of each Home section below the hero |

### Page data files added with the components

Each file explains its own fields in the comment at its top. In short:

- `data/runtimes.yaml` is a list of `id` (server or micro, also the card's anchor), `title`, `kicker` (the card's heading), `overview`, `points` (the card on the Runtimes page), `home` (the wording of the shorter card on Home: `overview` and `points`), `docs` (a key of `data/docs.yaml`) and `download` (a group of `data/releases.yaml`).
- `data/community.yaml` is a list of `link` (a key of `data/links.yaml`), `icon` (a file of `assets/icons/`), `title` and `text`.
- `data/compare.yaml` is a list of two columns: `tag`, `title`, `accent` or `dark` (which of the two card kinds), `points`, `actions` (buttons, with a site `path` or a `link` key) and `more`.
- `data/home.yaml` holds `eyebrow`, `title` and `intro` for `runtimes`, `start`, `docs`, `community`, `compare` and `news`.

URLs still live only in `data/links.yaml`. The address of a release file is worked out once, in `layouts/_partials/release.html`, as `url` on each artifact.

Navigation is in `hugo.toml` under `[menus]` — `main` for the header, and
`footer_product` / `footer_learn` / `footer_community` for the footer columns.

## Content

The site has five pages: Home, Downloads, Runtimes, About and Blog, plus the two
legal pages (Terms of Use and Privacy Policy) that only the footer links to. Everything
else that used to be a page is a link out (documentation, GitHub, Docker Hub,
azul.com) or a redirect.

```
content/
├── _index.md                    home (layouts/home.html)
├── _content.gotmpl              builds the redirect pages from data/redirects.yaml
├── downloads/_index.md          the artifacts, plus Docker images and Maven and Gradle
├── runtimes/_index.md           Payara Server Community and Payara Micro Community
├── terms-of-use.md              legal page, linked from the footer only
├── privacy-policy.md            legal page, linked from the footer only
├── about.md                     project and the Payara Foundation
├── blog/_index.md               the Foojay feed (data/foojay.json)
└── 404.md
```

### Table of contents

Automatic: a page gets one when its **content** has three or more `##` sections.
Two is a list rather than a structure, and a two-item sidebar costs more
attention than it saves. Only content headings count, so a template's section
headings never trigger it.

`toc:` still wins in both directions: `false` opts a long page out (`/runtimes/`
is mostly cards and `/downloads/` follows the distribution list), `true` forces
one onto a short page. The rule lives in `layouts/_partials/wants-toc.html`, and
`baseof.html` asks the same partial so `toc.js` loads exactly where a table of
contents is rendered.

### Front matter used by the layouts

| Key | Effect |
| --- | --- |
| `eyebrow` | Small label above the page title |
| `lede` | Intro paragraph in the dark page head |
| `toc` | Overrides the automatic table of contents in either direction |
| `actions` | List of `{label, url}` — buttons in the page head |
| `weight` | Order within a section listing |
| `runtimes` | The two runtime cards on `/runtimes/` (title, logo, overview, points, `docs` key, `download` group) |

An `actions` label may write `VERSION`, which is replaced with the current
release — front matter cannot run shortcodes.

### Shortcodes

| Shortcode | Use |
| --- | --- |
| `{{< release >}}` | Current version, or a named field (see above) |
| `{{% link "key" %}}` | A URL from `data/links.yaml`, so prose never carries a typed shared link |

## Front-end rules and components

The front end is one design built from a small set of components. Read [docs/FRONTEND-RULES.md](docs/FRONTEND-RULES.md)
before you change a template or a stylesheet: it holds the rules, the known exceptions and the checklist for adding a
component. [docs/COMPONENTS.md](docs/COMPONENTS.md) lists every partial and CSS component with its keys and an example.
`node tests/rules.mjs` checks the rules in a second and is part of `./test.sh`.

### Updating the theme

The colours, sizes and type roles are the design system's `payaraCommunityLight` and `payaraCommunityDark` themes. The
site keeps copies of the built theme files in `assets/ds/`, so a build needs no access to the design system package.
Nobody edits those files by hand. After a release of the package, unpack it and run
`node scripts/refresh-theme.mjs <folder of the unpacked package>`: it rewrites the seven theme files, and their headers
carry the version and the licence. Then run `./test.sh`.

To do: take the design system in as a package (a dependency the build installs) instead of copies. The repository
holds the theme files only, never the package itself.

## Validation

`./test.sh` is the gate. Run it before a push. CI runs the build, the link checks and the browser checks before the
deploy replaces the live site; it does not run `tests/rules.mjs` yet.

```bash
./test.sh            # rules, clean build, links, browser checks
./test.sh --fast     # same, minus the network half of the links check
```

First, `tests/rules.mjs` checks the front-end rules of [docs/FRONTEND-RULES.md](docs/FRONTEND-RULES.md) from the
sources, with no build: no raw colour or length (except the literals listed in `tests/rules.mjs`), no custom property that is not in the design system (and none named like the old gap ones), every `var(--x)` defined in `assets/ds`, no `style=`, font properties only in
`02-type.css`, no raw `<svg>`, no hand-written button, one definition per component, no CSS without a use, a comment
block on every component partial. It prints `file:line` and the rule number.

Then three layers, in increasing cost:

1. **A clean build** into `.gate/`, not `public/`, so the gate and a running `hugo server` cannot overwrite each
   other's output.
2. **`tests/links.mjs`.** Every internal link resolves to a file that exists,
   and every external link carries `target`/`rel` in the HTML rather than only
   after `nav.js` runs. `--remote` also asks whether the URLs promised by
   `data/` actually answer.
3. **`tests/e2e/`** — Playwright over the built output, at 1440×900 and on a
   phone viewport. See [tests/e2e/README.md](tests/e2e/README.md).
   `consistency.spec.mjs` checks that the same element (heading, card, button, link, table, code block) computes to
   the same style on every page, that only IBM Plex Sans Variable is used, that no page scrolls sideways at 390px with the root font size doubled, and that every new-tab link says so.
4. **The same checks again, against a build served from a subdirectory.** This
   is not paranoia — a whole class of bug is invisible at the root. `relURL`
   treats a **leading slash** as "already absolute" and returns the path
   untouched, so every hand-written `"/downloads/" | relURL` worked locally and
   404'd on the deploy, and `url("/fonts/…")` in the stylesheet meant no font
   loaded at all. The first push to the payara org repo failed on the first of
   those; the subdirectory pass found the second.

`tests/links.mjs` also checks that every `## ` heading in a content file appears
as a heading in the built page. A page can lose a whole section and still build,
still return 200 and still look complete — nothing else here can see that.

The browser layer is not belt-and-braces. Everything this site can get wrong
presents as a 200 with a full-looking page: the table of contents only exists
after JavaScript runs, and a single
element wider than the viewport makes a phone scroll sideways with nothing in
the markup to say so. Writing these checks found six real bugs — 136px of
sideways scroll from a wide code block, a table with no scroll container, two
adjacent code blocks with no gap, a sub-menu that Escape did not close, a guard that
had silently disabled a header control, and the dev server contaminating
`public/`.

The `--remote` half exists for a specific escape: a download button was built by
extrapolating `payara-ml-web` from `payara-ml`, and the real artifact is
`payara-web-ml`. It was a valid-looking link to a 404, and only asking nexus
could have found it.

### Linking, at any base path

GitHub Pages serves a project site from `/<repo>/`, and the workflow passes
that through `--baseURL`. Three rules keep links working there:

- **Never write a leading slash into `relURL` or `absURL`.** Hugo reads it as
  "already absolute" and skips the base path — `{{ "/x" | relURL }}` gives
  `/x`, while `{{ "x" | relURL }}` gives `/<repo>/x`. Prefer a page's own
  `.RelPermalink` and `.Permalink` where there is one.
- **Content and front matter may write plain paths** — `/downloads/`,
  `/downloads/#micro`. `layouts/_partials/site-url.html` strips the slash and
  runs them through `relURL`; the markdown link render hook and the page-head
  actions both call it, so prose stays readable.
- **CSS asset paths are relative to the stylesheet**, not the site root. The
  sheet is published at `<base>/css/…`, so `url("../fonts/x.woff2")` resolves
  correctly at any base path.

## Redirects

`data/redirects.yaml` lists every page of the old 26-page test site and where it
goes. `content/_content.gotmpl` turns each entry into a small static page
(`layouts/redirect.html`): a meta refresh plus a visible link, `noindex`, no site
chrome. GitHub Pages has no server-side redirects, so this is the mechanism. The
pages are kept out of every list, the sitemap and `llms.txt`.

`to` is a site path, a full URL, or `link:<key>` for a URL in `data/links.yaml`.
A list of targets (the old `/runtimes/production/`, which now points to both
azul.com product pages) produces a page that shows each as a link and does not
redirect on its own.

The old payara.fish and payara.org community and downloads URLs also need
entries here before go-live.

## Gotchas

### Two rules that are easy to get wrong

Both of these produced a CI failure that no local run could see, because both
depended on the deploy target.

**Never decide "external" by comparing hosts.** The rule is now "the author
wrote a scheme" — `https:`, `//`, `mailto:`. Comparing against
`site.BaseURL`'s host made the answer change with `--baseURL`: crac.org links
to sibling GitHub Pages sites such as `crac.github.io/openjdk-builds/`, which
are separate sites sharing a host. Built for crac.org they were external; built
for crac.github.io the same links became internal, while `tests/links.mjs`
still expected a `target`. A rule whose answer changes with the domain will
disagree with something.

**Never compare `.RelPermalink` against a root-absolute literal.** It carries
the base path, so on a project site `.RelPermalink` is `/<repo>/about/` and a
test against `"/about/"` silently stops matching. Use `.File.Path` —
`about.md` wherever the site is served from. Several places had this: the edit
link's skip list, `llms.txt`, and — failing silently — which pages
get the release artwork as their social card.

The subdirectory pass in `test.sh` now runs the **whole** browser suite rather
than a `--grep` subset. It had been narrowed to the specs that seemed
base-path-sensitive, which is exactly the guess that let the edit-link failure
through: there is no knowing in advance which spec a base-path bug shows up in.

## Machine-readable indexes

Three, all generated from the same content as the pages:

- **`sitemap.xml`** — Hugo's. The redirect pages are excluded.
- **`llms.txt`** — the [llmstxt.org](https://llmstxt.org/) convention, from
  `layouts/home.llms.txt`. The page list, the current release, the artifact
  URLs, the release history and a short "notes for a model" section stating the
  things that are easy to get wrong about Community versus supported builds.
  Declared as an output format in `hugo.toml`.
There is no RSS feed: the blog is the Foojay feed, which has its own.

## Navigation

`hugo.toml` under `[menus]`. An entry that points at one of the five pages uses
`pageRef`; one that points elsewhere (documentation, GitHub, Foojay) uses `url`.
**Weight `0` reads as unset** and sorts last.

`layouts/_partials/nav-state.html` decides what is highlighted: `page` for the
page you are on, `section` for the top-level item that contains it. It tests
URLs rather than relying on Hugo's `HasMenuCurrent`, which does not know about
a blog post under `/blog/`.

`layouts/_partials/breadcrumbs.html` renders the trail on every page but the
home page, from `.Ancestors`, and emits matching `BreadcrumbList` JSON-LD from
the same data. It skips an ancestor with no `RelPermalink`. Crumb labels come from
`linkTitle`, so a page can have a headline title ("Server or Micro? Your pick.")
and a short label ("Runtimes") without the two fighting.

## Design

Every colour, size, space, radius, shadow, type role and duration is a token of the design system's
`payaraCommunityLight` theme, with `payaraCommunityDark` for the dark mode and for the blocks that stand on a dark
field. The theme files are in `assets/ds/` (see Updating the theme), and no stylesheet of the site states a colour or a
length of its own. `docs/FRONTEND-RULES.md` lists the few values that have no token.

The header carries a button that switches between the light and the dark theme (`layouts/_partials/theme.html`,
`assets/js/theme.js`). A first visit follows the system setting, and a choice made with the button is remembered.

The logo is the colour lockup on a light page and the white one on a dark page or a dark block
(`layouts/_partials/logo.html`).

### Type

The site uses one font for everything: **IBM Plex Sans Variable**, the design system's face, self-hosted in
`static/fonts/` (one latin file) and registered in `assets/ds/fonts.css`. There is no fixed-width face: code blocks,
inline code, the terminal in the hero, version numbers, file names and commands are all Plex. Where figures must line up
(versions, file names, stats, tables) the body type role sets `font-variant-numeric: tabular-nums` in
`assets/css/02-type.css`, and everything inherits it. `node tests/rules.mjs` fails on any other family, on a fixed-width
keyword and on a second font file.

The hero's glyph fish needs a fixed grid, which a proportional face does not give. The poster draws each glyph in a cell
of one fixed width (`.hero__cell`, a literal 0.7em with a "no package token" comment), and `assets/js/hero.js` draws each glyph at its
grid position on the canvas.

### The release rail

The one deliberately distinctive element. A Payara Community version number is
a date (`7.2026.8` is the eighth month of 2026), so the release history is
drawn as a ruler under the hero, newest on the right, the current release lit.
It encodes the monthly cadence, which is the actual argument for Community, and
it doubles as navigation into the release notes.

### Assets

Everything Hugo should resize lives in `assets/`, not `static/` — `static/` is
copied verbatim, so a 2240px JPEG dropped there is served whole into a 200px
thumbnail slot. `assets/` gets the image pipeline: exact sizes, WebP where it
helps, and content-hashed filenames.

- `assets/icons/` — the Tabler outline icons the site draws (MIT, Copyright (c) 2020-2026 Paweł Kuna; the licence text is in `assets/icons/LICENSE`). `layouts/_partials/icon.html` inlines them.
- `assets/img/logo/` — the official logo set. The favicon is made from it.
- `assets/img/logo-preview/` — the six lockups the pages show, resized per use (see the README in that folder).
- `assets/ds/` — the theme files of the design system and the font registration (see Updating the theme).
- `assets/hero/` — the fish of the home hero, drawn as text.
- `assets/artwork/` — the campaign and page artwork. **Drop new artwork here.**
- `static/fonts/` — the one woff2 file of IBM Plex Sans Variable, served as-is, and the text of its licence (SIL Open Font License 1.1) beside it.

### Artwork

Seven files arrived; three are used on the site and the rest are for contexts
the site does not own. That is not an oversight, it is what they are for:

| File | Where |
| --- | --- |
| `social_logo.jpg` | The social card (`params.socialImage`, and the release artwork of the home and downloads pages): the fish alone, centred on white, kept inside the middle 630px so a square crop does not cut it |
| `payara_community_release.jpg` | The generic new-release banner. Unused on the site now; for announcements elsewhere |
| `page_header_1.jpg` | Unused: the orange lockup banner, formerly the social card |
| `page_header_2.jpg` | The band under the head on both container pages |
| `page_header_3/4.jpg` | Unused: 548px versions of 1 and 2, and Hugo resizes from the large ones |
| `email_header_1/2.jpg` | Unused on the site: they are email banners |

**The orange lockup banners are deliberately not used at the top of pages.**
They are a logo on a gradient, and every page already shows the logo in the
masthead — a banner there duplicates it and pushes the `h1` down. They are
right where there is no site chrome around them, which is exactly what a social
card is.

Three placements, three conventions:

- **A release's art** is named in `data/releases.yaml` under `artwork`, so it is
  replaced on release day with the version and the download URLs. It is only a
  social card, so the generic `artwork/payara_community_release.jpg` normally
  stays; give a release its own file only for a special announcement.
- **A page's art** is `image:` in its front matter, rendered by
  `layouts/_partials/page-art.html` as a bounded band under the head. Cropped
  to 4.2:1 on purpose: at the source ratio the pale Docker card was taller than
  the head above it and became the loudest thing on the page.
- **A post's art** is also `image:`, shown at the article's measure and as a
  thumbnail in the listing. A post without one renders no thumbnail rather than
  a placeholder, so three posts do not pretend to be a gallery.

`layouts/_partials/social-image.html` resolves the social card in order of how
specific it is — the page's own `image`, then the release artwork for the pages
about the release, then `params.socialImage` — and crops to 1200×630, the size
every platform reads. JPEG rather than WebP, because several scrapers still do
not accept WebP.

## Accessibility and performance

- One concatenated, minified, fingerprinted stylesheet; no external CSS or JS.
- Self-hosted fonts — no third-party font request, so no GDPR question.
- Icons are inline SVG; there is no icon font.
- JavaScript is four small files, all optional: `nav.js` (mobile menu, a safety net for external links, the copy
  button of a code block), `toc.js` (marks the section you are reading in the row of in-page links, loaded only on
  pages that render one), `theme.js` (the light and dark switch) and `hero.js` (the story of the home hero, loaded
  only there). No page needs any of them to be read.
- External links open in a new tab with `rel="noopener"` — handled for prose by
  the render hook in `layouts/_markup/render-link.html` and for
  template-authored links by `layouts/_partials/link-attrs.html`.
- Skip link, visible focus rings, and `prefers-reduced-motion` respected.

## Still to verify before this goes public

The structure and the design are ready for review. These content points are
not, and each is deliberately isolated in one place:

- **Copy is a first draft** written from the sources in `BRIEFING.md`. It reads
  as finished on purpose — a lorem-ipsum site cannot be judged — but it has not
  been through Payara or Azul review.
- **Social links** in `hugo.toml` are taken from the current payara.org and
  include two X accounts and two Facebook pages of unclear status. Confirm
  which ones the team still uses.
- **Community 6, 5 and 4** are linked to the Maven repository, matching the
  Azul downloads page. Confirm that is still where they should point.

Everything in `data/` is verified: the artifact URLs resolve against
`nexus.payara.fish`, the documentation paths against
`docs.azul.com/payara-community/sitemap.xml`, the release train and the fix
counts against the published release notes, the container tags against Docker
Hub, and the Maven coordinates against Maven Central.

## Edit this page

Every page with a source file carries an "Edit it on GitHub" link at the foot,
pointing at the markdown file behind it. It is rendered from `baseof.html`
rather than from each page template, so no template can forget it and the
placement cannot drift between sections.

The home page deliberately does not have one, because it is built from `data/`
and its markdown holds nothing but front matter. The 404 is skipped too.

`params.repo` and `params.repoBranch` in `hugo.toml` set the target, and the
branch is the one Pages deploys from — so an edit made through that link is an
edit to what the site serves. `tests/links.mjs` checks that every edit link
names a file that actually exists in the repository: a wrong prefix, or a page
whose source moved, gives a link that looks fine and lands on GitHub's 404, and
nobody clicks their own edit link often enough to notice.

## Trademarks

Payara and its logos are trademarks of Payara Foundation. Java and Java EE are
registered trademarks of Oracle and its affiliates. Jakarta EE is a trademark
of the Eclipse Foundation. GlassFish is a registered trademark of the Eclipse
Foundation.
