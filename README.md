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

Search needs one more step, because Pagefind reads built HTML rather than
content files — `hugo server` alone has no index, and the search page says so
instead of failing silently:

```bash
hugo --gc --minify && npx -y pagefind@1 --site public && npx -y serve public
```

## Deployment

`.github/workflows/hugo.yml` builds on every push to `main`, runs Pagefind over
the built output, and publishes to GitHub Pages. The workflow passes `--baseURL` from the Pages configuration, so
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
the release rail on the home page and the `/releases/` page. Older entries only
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

**`data/links.yaml`** holds the shared outbound links (GitHub, Issues,
Discussions, forum, Stack Overflow, social, docs, Azul Payara). GitHub
Discussions replaces the forum but is not enabled on `payara/Payara` yet, so
`discussionsEnabled` is `false` and the templates keep showing the forum. Set it
to `true` once Discussions is on and the Discussions link takes the forum's place.
The forum links written inside content pages need editing by hand at that point.

Link to the reference documentation with the `doc` shortcode, never a typed URL:

```markdown
[Security]({{% doc "security" %}})
```

The key is the `key` of a section in `data/docs.yaml`; an unknown key fails the build.

## The blog feed

`/blog` lists the articles of the [Foojay Payara category](https://foojay.io/today/category/payara/)
beside the posts in `content/blog/`. The articles live in `data/foojay.json`. The
category feed (`https://foojay.io/today/category/payara/index.xml`) only holds the
newest 30, so `scripts/GetFoojayPosts.java` merges new posts into that file
instead of replacing it.
`.github/workflows/foojay-feed.yml` runs it daily, commits the file when it
changed and starts a site build. To run it by hand: `jbang scripts/GetFoojayPosts.java`.

## Other data files

| File | What it drives |
| --- | --- |
| `data/releases.yaml` | Every release: current release, download buttons, the rail and `/releases/` |
| `data/docs.yaml` | The documentation index tiles and the `doc` shortcode, paths verified against the docs sitemap |
| `data/links.yaml` | Shared outbound links, and the GitHub Discussions switch |
| `data/foojay.json` | The Foojay articles on `/blog`, maintained by `scripts/GetFoojayPosts.java` |

Navigation is in `hugo.toml` under `[menus]` — `main` for the header, and
`footer_product` / `footer_learn` / `footer_community` for the footer columns.

## Content

```
content/
├── _index.md                    home (layouts/home.html)
├── search.md                    Pagefind search page (layouts/search.html)
├── downloads/                   download hub
│   ├── docker.md                container images
│   └── maven.md                 Maven and Gradle
├── runtimes/                    the platform
│   ├── _index.md                overview: the two runtimes side by side
│   ├── payara-server.md         Payara Server Community
│   ├── payara-micro.md          Payara Micro Community
│   └── production.md            Community vs. supported Azul Payara
├── get-started/                 routes into three walkthroughs
│   ├── payara-server.md
│   ├── payara-micro.md
│   └── docker.md
├── releases/                    the release train
├── documentation.md             index into docs.azul.com
├── community/
│   ├── _index.md                overview, with the channel list
│   ├── contribute.md
│   ├── get-help.md
│   └── java-user-groups.md
├── about.md                     project, Foundation, Azul stewardship
├── blog/
│   └── 2026/                    one directory per year
└── 404.md
```

The three pages under `content/runtimes/` carry `aliases` for the flat paths
they used to sit at (`/payara-server/` and so on), so an early link still
resolves.

Blog posts are filed per year, but the year is not part of the URL: the
`[permalinks]` rule in `hugo.toml` keeps posts at `/blog/<slug>/` so a
permalink survives being refiled.

### Table of contents

Automatic: a page gets one when its **content** has three or more `##` sections.
Two is a list rather than a structure, and a two-item sidebar costs more
attention than it saves. Only content headings count, so a template's section
headings never trigger it.

This used to be a `toc: true` flag and the flag kept being forgotten —
`/downloads/maven/` and `/downloads/docker/` both had four sections and no way
to navigate them, with nothing in the front matter to say anything was missing.
`toc:` still wins in both directions: `false` opts a long page out (only
`/runtimes/` does, being mostly cards), `true` forces one onto a short page.
The rule lives in `layouts/_partials/wants-toc.html`, and `baseof.html` asks the
same partial so `toc.js` loads exactly where a table of contents is rendered.

### Front matter used by the layouts

| Key | Effect |
| --- | --- |
| `eyebrow` | Small mono label above the page title |
| `lede` | Intro paragraph in the dark page head |
| `toc` | Overrides the automatic table of contents in either direction |
| `actions` | List of `{label, url}` — buttons in the page head |
| `weight` | Order within a section listing |
| `logo`, `route_for`, `overview`, `overview_points` | The runtime's card on `/runtimes/` |
| `route_for`, `route_command`, `route_steps` | The walkthrough's card on `/get-started/` |

An `actions` label may write `VERSION`, which is replaced with the current
release — front matter cannot run shortcodes.

### Shortcodes

| Shortcode | Use |
| --- | --- |
| `{{< release >}}` | Current version, or a named field (see above) |
| `{{% note %}}…{{% /note %}}` | Highlighted aside. **Percent delimiters**, not angle brackets: its output is a block, and the angle-bracket form leaves Hugo free to drop that block inside a paragraph |
| `{{< downloads >}}` | The full artifact list, anywhere |
| `{{< tiles "docs" >}}` | The documentation index |

## Validation

`./test.sh` is the gate, and it is what CI runs before the deploy replaces the
live site.

```bash
./test.sh            # clean build, search index, links, browser checks
./test.sh --fast     # same, minus the network half of the links check
```

Three layers, in increasing cost:

1. **A clean build**, and it refuses to start while a `hugo server` is running.
   That is not fussiness: `hugo server` keeps **rewriting `public/`** with its
   own livereload-injected copies — all 27 pages, within seconds of starting —
   so a gate run with a dev server open races it and grades the server's output.
   It cost an hour once: a page came out with a half-rendered shortcode and a
   whole section missing, and the shortcode was fine. `tests/links.mjs` fails on
   any page carrying a livereload script, whatever the cause.
2. **`tests/links.mjs`.** Every internal link resolves to a file that exists,
   and every external link carries `target`/`rel` in the HTML rather than only
   after `nav.js` runs. `--remote` also asks whether the URLs promised by
   `data/` actually answer.
3. **`tests/e2e/`** — Playwright over the built output, at 1440×900 and on a
   phone viewport. See [tests/e2e/README.md](tests/e2e/README.md).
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
presents as a 200 with a full-looking page: search is filled in client-side, the
menus and the table of contents only exist after JavaScript runs, and a single
element wider than the viewport makes a phone scroll sideways with nothing in
the markup to say so. Writing these checks found six real bugs — 136px of
sideways scroll from a wide code block, a table with no scroll container, two
adjacent code blocks with no gap, Escape not closing a sub-menu, a guard that
had silently disabled the desktop search box, and the dev server contaminating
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

## Search

Pagefind, with no search service and no API key. It crawls the HTML Hugo has
already written and puts a static, chunked index next to it in
`public/pagefind/`, which `layouts/search.html` loads client-side.

What gets indexed is decided in `layouts/baseof.html`:

- `data-pagefind-body` on `<main>` puts Pagefind into opt-in mode, so the
  header, the nav and the footer never turn up in a result.
- `data-pagefind-filter="section:…"` tags each page with its top-level section,
  which is what lets the search page group results under headings. Root-level
  pages have no section of their own and file under `platform`.
- A pager past the first is left out — it renders the same listing with a
  different slice below it, and the pages it lists are indexed in their own
  right.

Section order and labels are the `ORDER` and `LABELS` maps at the top of the
script in `layouts/search.html`. A section missing from them still appears,
after the named ones, so adding content can never silently hide it.

The header box is a plain `GET` to `/search/?q=…`, so it works before any
JavaScript runs — with no script the magnifier is just a submit that lands on
the search page.

In the bar it is a magnifier, and the field opens as a popover underneath it
rather than expanding in place. That matters: an inline field that grows pushes
the nav list past the available width and wraps the download button onto a
second row, and a form stretched across the whole bar covers the logo and reads
as a mode change. The popover is positioned against `.masthead__inner`, so it
hangs clear of the bar and lines up with the content column at any bar height.
In the mobile drawer the same form renders as a plain inline field, where there
is room for one.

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
the base path, so on a project site `.RelPermalink` is `/<repo>/search/` and a
test against `"/search/"` silently stops matching. Use `.File.Path` —
`search.md` wherever the site is served from. Four places had this: the edit
link's skip list (which is how `/search/` got an edit link in CI and not
locally), the human sitemap, `llms.txt`, and — failing silently — which pages
get the release artwork as their social card.

The subdirectory pass in `test.sh` now runs the **whole** browser suite rather
than a `--grep` subset. It had been narrowed to the specs that seemed
base-path-sensitive, which is exactly the guess that let the edit-link failure
through: there is no knowing in advance which spec a base-path bug shows up in.

## Machine-readable indexes

Three, all generated from the same content as the pages, and all listed on
[/sitemap/](https://payara.org/sitemap/):

- **`sitemap.xml`** — Hugo's, with `/search/` and `/sitemap/` excluded: neither
  has content of its own to rank on.
- **`llms.txt`** — the [llmstxt.org](https://llmstxt.org/) convention, from
  `layouts/home.llms.txt`. The page list, the current release, the artifact
  URLs, the release history and a short "notes for a model" section stating the
  things that are easy to get wrong about Community versus supported builds.
  Declared as an output format in `hugo.toml`.
- **`index.xml`** — the feed, from `layouts/rss.xml`. Both the home and blog
  feeds carry the blog posts, because that is the only thing here worth
  syndicating. Hugo's built-in template listed `.RegularPages`, which produced
  an *empty* blog feed once posts moved into `content/blog/<year>/`.

## Navigation

`hugo.toml` under `[menus]`. Top-level entries carry an `identifier`; children
point at it with `parent`. Two things worth knowing before editing it:

- **Give every entry an `identifier` if its name is not unique.** Hugo derives
  one from the name when none is given, so two children both called "Overview"
  became one entry and the first silently disappeared.
- **Weight `0` reads as unset** and sorts last. The first child of a group needs
  `weight = 1`.

`layouts/_partials/nav-state.html` decides what is highlighted: `page` for the
page you are on, `section` for the top-level item that contains it. It tests
URLs rather than relying on Hugo's `HasMenuCurrent`, which does not know about
a blog post under `/blog/`. Sub-menu entries are matched exactly — without
that, the entry repeating its parent ("All downloads", "Quick start") lit up for
every sibling beneath it.

`layouts/_partials/breadcrumbs.html` renders the trail on every page but the
home page, from `.Ancestors`, and emits matching `BreadcrumbList` JSON-LD from
the same data. It skips an ancestor with no `RelPermalink`, which is how a blog
post steps over `content/blog/<year>/`. Crumb labels come from `linkTitle`, so
a page can have a headline title ("Two runtimes, one platform") and a short
label ("Runtimes") without the two fighting.

## Design

Taken from the Azul brand guidelines (slides 14–18 for typography, 32 and 37
for the Payara Community colour ramp). Tokens live in
`assets/css/01-tokens.css` and nothing outside that file states a colour.

Two rules from the guidelines are baked in and should not be worked around:

- **Contrast pairs.** Orange 900 (`#7C1F09`) for orange text on light grounds,
  Orange 100 (`#FFE7CC`) on dark. The mid-ramp oranges are for graphics and
  large numerals, not body text.
- **Logo on dark.** The coloured fish loses contrast against a dark ground, so
  navy sections use the `_White` logo variants. The hero watermark uses
  `Azul_Payara_Community_Icon_White.png` for this reason.

Azul purple (`#925CFF`) is marked "necessary use only" in the guidelines, so it
appears exactly once: the "Stewarded by Azul" pill in the footer.

### Type

The brand face is **Avenir Next LT Pro**, which is licensed and cannot be
served publicly. The stack in `--font-sans` names it first and falls back to
**Mulish**, self-hosted in `static/fonts/`, which is a close match. If Azul
licenses the webfont, drop the woff2 files into `static/fonts/`, add the
matching `@font-face` blocks to `assets/css/00-fonts.css`, and every heading
picks it up with no other change.

**JetBrains Mono** carries version numbers, file names, commands and the
structural labels — the material a developer reads as data rather than prose.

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

- `assets/img/logo/` — the logo set, resized per use. Originals stay in
  `input/logo/`.
- `assets/artwork/` — the campaign and page artwork. **Drop new artwork here.**
- `static/fonts/` — the woff2 files, which are served as-is and correctly so.

### Artwork

Seven files arrived; three are used on the site and the rest are for contexts
the site does not own. That is not an oversight, it is what they are for:

| File | Where |
| --- | --- |
| `azul_payara_community_release_202608.jpg` | The release panel on `/downloads/`, the 7.2026.8 post and its listing thumbnail, and the social card for the release pages |
| `page_header_1.jpg` | `params.socialImage` — the site-wide social card |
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
  replaced on release day with the version and the download URLs. Name the next
  one `artwork/azul_payara_community_release_<year><month>.jpg`.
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
- JavaScript is three small files, all optional: `nav.js` (mobile menu,
  sub-menus, header search box, external-link pass), `toc.js` (marks the
  section you are reading in the table of contents, loaded only on pages with
  `toc: true`) and the inline script on the search page. Nothing else on the
  site depends on any of them.
- External links open in a new tab with `rel="noopener"` — handled for prose by
  the render hook in `layouts/_markup/render-link.html` and for
  template-authored links by `nav.js`.
- Skip link, visible focus rings, and `prefers-reduced-motion` respected.

## Still to verify before this goes public

The structure and the design are ready for review. These content points are
not, and each is deliberately isolated in one place:

- **Copy is a first draft** written from the sources in `BRIEFING.md`. It reads
  as finished on purpose — a lorem-ipsum site cannot be judged — but it has not
  been through Payara or Azul review.
- **The three blog posts** are illustrative, to show what the listing and the
  post layout look like. Only the 7.2026.8 post is built from a real release.
- **`content/get-started/*`** contains commands that follow the documented
  behaviour but have not been run end to end on this release. Worth one pass by
  someone with a terminal open.
- **The JDBC example** in `get-started/payara-server.md` names a specific
  PostgreSQL driver version; check it before publishing.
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

Three pages deliberately do not have one, because the link would be a trap:
`/search/` and `/sitemap/` are laid out entirely by their templates and their
markdown holds nothing but front matter, and the home page is built from
`data/`. The 404 is skipped too.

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
