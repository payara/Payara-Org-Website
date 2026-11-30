# Components

Every repeated element of the site is one partial and one CSS component. The keys below come from the comment block at the top of each partial; if they differ, the partial is right. Rules: [FRONTEND-RULES.md](FRONTEND-RULES.md). Adding one: the checklist there.

Each partial takes one `dict`. Defaults are in brackets.

## Partials

| Partial | Keys (default) | Example | Used in |
|---|---|---|---|
| `button.html` | `href`*, `label`*, `kind` (secondary; primary), `small` (false), `icon` (none; download, external, arrow), `id`, `labelledby`, `title` | `{{ partial "button.html" (dict "href" ("downloads/" \| relURL) "label" "Download" "kind" "primary" "icon" "download") }}` | home, downloads, runtimes, page-head, download-groups, masthead |
| `link.html` | `href`*, `label`*, `kind` (plain; arrow, external), `title` | `{{ partial "link.html" (dict "href" "https://docs.azul.com/" "label" "Docs" "kind" "arrow") }}` | home, downloads, runtimes, release-rail, download-groups, `render-link.html` (every Markdown link) |
| `new-tab-note.html` | none | `{{ partial "new-tab-note.html" . }}` inside a `target="_blank"` link | button, link, card, footer-col, footer, masthead, edit-page, release-rail |
| `icon.html` | `name`* (a file of `assets/icons/` without `.svg`; the comment in `icon.html` lists them), `size` (s; m, xl). A plain string is the name | `{{ partial "icon.html" (dict "name" "download" "size" "m") }}` | button, card, masthead, footer, home (terminal, pause control) |
| `logo.html` | `name` (community; server, micro), `variant` (color; white; with color a hidden white twin follows when a white file exists, shown when `<html data-theme="dark">`), `height` (header; product, footer), `alt` ("") | `{{ partial "logo.html" (dict "name" "server" "height" "product" "alt" "Payara Server") }}` | masthead, footer, card |
| `section.html` | `ground` (none; quiet, tint, navy), `tight` (false), `id`, `labelledby`, `eyebrow`, `title`, `intro` (string or list), `href` (makes the title a link), `level` (2), `split` (false; heading block left and `inner` right from 64rem), `center` (false), `actions` (HTML buttons under the intro), `inner` (HTML) | `{{ partial "section.html" (dict "ground" "quiet" "id" "choose" "title" "Choose" "inner" $inner) }}` | home, downloads, runtimes, blog, download-groups, prose |
| `card.html` | `kind` (plain; product, link, feed, accent, dark), `split` (false), `id`, `href`, `title`, `titleid`, `level` (3), `logo`, `logoalt`, `icon`, `tag`, `meta`, `text`, `points`, `arrow` (false), `inner` (HTML) | `{{ partial "card.html" (dict "kind" "product" "logo" "server" "title" "Payara Server" "text" "..." "inner" $buttons) }}` | home, runtimes, download-groups, feed-item |
| `feed-item.html` | the item's `title`, `link`, `summary`, `date`; `source`*, `level` (3), `style` (card; lead) | `{{ partial "feed-item.html" (merge . (dict "source" "Foojay")) }}` | home, blog |
| `prose.html` | `page`*, `sections` (false; every `##` becomes its own section: a list is split heading left and card right, a table is full width), `center` (ids of the `##` sections to centre) | `{{ partial "prose.html" (dict "page" .) }}` | single, downloads, runtimes |
| `code-block.html` | `code`*, `navy` (false) | `{{ partial "code-block.html" (dict "code" "asadmin start-domain") }}` | home. Fenced Markdown gets the same markup from `hugo.toml` |
| `page-head.html` | the page as context; front matter `eyebrow`, `lede` (or description), `actions` | `{{ partial "page-head.html" . }}` | single, downloads, runtimes, blog |
| `subnav.html` | `page`*, `before`, `after` (lists of `id` and `label`), `only` (false) | `{{ partial "subnav.html" (dict "page" .) }}` | single, downloads, runtimes, blog |
| `theme.html` | `part`* (head: the dark sheet and the script that turns it on; control: the button) | `{{ partial "theme.html" (dict "part" "control") }}` | baseof, masthead |
| `copy-button.html` | none | `{{ partial "copy-button.html" . }}` once per page | baseof |
| `footer-col.html` | `title`*, `items`* (list of `url` and `label`) | `{{ partial "footer-col.html" (dict "title" "Learn" "items" $items) }}` | footer |
| `download-groups.html` | `page`*, `cards` (false) | `{{ partial "download-groups.html" (dict "page" . "cards" true) }}` | downloads |

\* required.

Not components, but called from several places: `breadcrumbs`, `edit-page`, `footer`, `masthead`, `page-art`, `release-rail` (page blocks); `release`, `release-counts`, `legal` (data); `link-attrs`, `site-url`, `nav-state`, `wants-toc` (small helpers); `head-assets`, `seo`, `social-image` (head). Hooks: `_markup/render-link.html`, `_markup/render-table.html`. Shortcodes: `link`, `release`, `legal`.

## CSS components

All in `assets/css/05-components.css` unless named. Modifiers are BEM (`block--modifier`).

| Class | Modifiers | Made by | File |
|---|---|---|---|
| `.icon` | `--s --m --xl` | `icon.html` | 05 |
| `.logo` | `--header --product --footer` | `logo.html` | 05 |
| `.btn`, `.btn-row` | `--primary --secondary --small --icon` | `button.html`; the menu toggle, the pause control, the theme switch and the copy button are `<button>` by hand | 05 |
| `.link` | `--arrow --external` | `link.html` | 05 |
| `.section`, `.section-head`, `.eyebrow` | `--quiet --tint --tight --split --center` (navy is `.navy` + the light scope on the section, dark scope on its `.wrap`) | `section.html` | 05 |
| `.card` | `--product --link --feed --accent --dark --split` | `card.html` | 05 |
| `.tag`, `.list`, `.steps`, `.stats` | `.stats--figures --text` | `card.html`; `home.html` and `downloads/list.html` for steps and stats | 05 |
| `.prose` | `--wide` | `prose.html`, Markdown | 05 |
| `.table-card` | `--stack` | `render-table.html`, `download-groups.html` | 05 |
| `.code-block` | `.code-block__copy` (the copy button, `copy-button.html` and `nav.js`) | `code-block.html`, `hugo.toml` | 05, 06 (Chroma) |
| `.files`, `.file` | | `download-groups.html` | 05 |
| `.subnav` (also `.toc` for `toc.js`) | | `subnav.html` | 05 |
| `.page-art`, `.edit-page` | | `page-art.html`, `edit-page.html` | 05 |
| `.page-head`, `.crumbs`, `.rail` | | `page-head.html`, `breadcrumbs.html`, `release-rail.html` | 04 |
| `.hero`, `.term` | `.hero__cell`: one glyph of the poster in a fixed-width cell | `home.html` (once) | 04 |
| `.masthead`, `.footer` | | `masthead.html`, `footer.html` | 03 |
| `.wrap`, `.grid` | `.grid--2 --3 --4` | `section.html` (wrap); templates (grid) | 02 |
| `.visually-hidden`, `.skip-link` | | helpers | 02 |

Type: one family, IBM Plex Sans Variable, for everything (code, terminal, versions, file names too). Figures line up through `font-variant-numeric: tabular-nums` on the body role; headings use `--lineheight-unitless-heading-tight`. `.card--dark`, the page head and the hero paint the field of the brand, a gradient token of the theme (see FRONTEND-RULES). The header and the footer follow the mode of the page, which the theme switch of the header sets (`theme.html`, `theme.js`). A navy section is a pair of elements: `.navy` with the light scope paints the navy, the `.wrap` inside carries the dark scope. A code well in a navy section is `.navy.navy--well` around the block (`code-block.html`, key `navy`). The release rail and the in-page links run to the window's edge and fade out at the right, which says they scroll. Type roles for all of these are in `02-type.css`. Values the design system lacks are plain literals with a `no package token` comment, listed in FRONTEND-RULES Known exceptions.
