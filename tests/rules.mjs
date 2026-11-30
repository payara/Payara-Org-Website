/**
 * The rules gate: docs/FRONTEND-RULES.md, part B, checked by machine. Plain Node, no dependencies, reads the sources
 * (assets/css, layouts, content, assets/js, hugo.toml), never the built site, so it needs no build and runs in a
 * second. Every failure names file:line and the rule, as "B5" for rule 5 of part B.
 *
 *   B1   one element, one component: .btn, .card, .table-card, .code-block, .section are defined once; no hand-typed
 *        button, no hand-typed wrap; PNG and SVG images only through logo.html
 *   B2   a component partial opens with its comment block
 *   B4   no style, class or SVG in Markdown
 *   B5   no raw colour and no raw px, rem, em or ch length, except the short list NO_TOKEN_LITERALS below; no custom
 *        property named like the old gap ones or any other invented one (only LOCAL_PROPERTIES); every var(--x) is defined in the
 *        design system theme files in assets/ds
 *   B6   font properties only in 02-type.css; one font family, no fixed-width face anywhere (no family, no keyword, no
 *        font file, no token, no word for one in CSS, templates, scripts or static/fonts)
 *   B8   no style= and no <style> in templates
 *   B9   icons are Tabler: no raw <svg> outside icon.html, no text glyph used as an icon
 *   B10  buttons come from button.html
 *   B13  no CSS selector without a use
 *
 * Usage: node tests/rules.mjs
 */
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { join, relative, sep, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const fail = (file, line, rule, msg) => failures.push(`${file}:${line}  [${rule}]  ${msg}`);

/* ------------------------------------------------------------------ exceptions */
/* Every exception is named here, with its reason. Nothing else is allowed. */

/* B5. The one raw length that is allowed: 1px, in the visually-hidden recipe. It is the standard clip pattern, where
   the size must be exactly one device-independent pixel for the element to stay in the accessibility tree and take
   no room; no design system size token means "one pixel". */
const ONE_PX = [
  { file: 'assets/css/02-base.css', selector: '.visually-hidden', why: 'the clip pattern for screen-reader-only text needs exactly 1px' },
];

/* B5. The values that have no design system token. Each is written as a plain literal inside the one rule that needs it,
   with a "no package token" comment, and is listed in docs/FRONTEND-RULES.md (Known exceptions). This is the whole
   list: a literal that is not here fails, and an entry that no longer matches anything fails too. Numbers with no unit
   (7 / 6 in 02-type.css) are not lengths and this check does not see them; the docs list them. */
const NO_TOKEN_LITERALS = [
  { file: 'assets/css/05-components.css', value: '54ch', why: 'the text measure; the package has no reading width' },
  { file: 'assets/css/05-components.css', value: '66ch', why: 'the measure of prose, the text one reads through; the package has no reading width' },
  { file: 'assets/css/05-components.css', value: '16rem', why: 'smallest column of the stats grid; no token is a column width' },
  { file: 'assets/css/04-hero.css', value: '0.7em', why: 'width of one glyph cell of the hero fish' },
  { file: 'assets/css/04-hero.css', value: '1ch', why: 'the terminal caret is one character wide' },
];

/* B5. Custom properties the site may declare itself. They are mechanical, not design tokens: the hero reads four of them
   in JavaScript to paint a canvas (a canvas cannot read var()), hero.js writes --resolve, a link mark names its mask URL,
   and head-assets.html generates --icon-<name> (a data URL of a Tabler file). None holds a design value. */
const LOCAL_PROPERTIES = [
  '--hero-ink-dot', '--hero-ink-scan', '--hero-ink-mark', '--hero-ink-frame', // read by assets/js/hero.js
  '--resolve',                                                                 // written by assets/js/hero.js
  '--mark',                                                                    // the mask URL of a link's arrow or external mark
  '--page-field',                                                              // the gradient token of the brand field, read at the root so a block in the dark scope paints the one of the page mode
];
/* The name of the old gap properties, assembled so that this file does not itself contain it (a grep for it stays empty). */
const GAP_PREFIX = '--' + 'gap-';
const LOCAL_PROPERTY_PREFIXES = ['--icon-'];                                  // generated in head-assets.html

/* B6. Font properties: 02-type.css only. The font-face files are in assets/ds/ (outside assets/css), and are not scanned. */
const FONT_FILES = ['assets/css/02-type.css'];

/* B10. A <button> that is not a link cannot come from button.html (it renders an <a>). These two are written by hand
   with the button classes, each in the one partial or page that owns it. */
const BTN_ALLOWED = [
  { file: 'layouts/_partials/button.html', why: 'the partial itself' },
  { file: 'layouts/_partials/masthead.html', why: 'the menu toggle is a <button>, not a link' },
  { file: 'layouts/home.html', why: 'the motion pause control is a <button>, not a link' },
  { file: 'layouts/_partials/theme.html', why: 'the theme switch is a <button>, not a link' },
  { file: 'layouts/_partials/copy-button.html', why: 'the copy button of a code block is a <button>, not a link' },
];

/* B1. class="wrap" is the page column. section.html writes it for every section; the chrome blocks sit outside any
   section (header, page head, footer, edit strip, row of in-page links) and carry their own. */
const WRAP_ALLOWED = [
  'layouts/_partials/section.html',
  'layouts/_partials/masthead.html',
  'layouts/_partials/footer.html',
  'layouts/_partials/page-head.html',
  'layouts/_partials/edit-page.html',
  'layouts/_partials/subnav.html',
  'layouts/_partials/page-art.html',     // the artwork band under a page head is not a section
  'layouts/_partials/release-rail.html', // the release train is one band with its own landmark
];

/* B1. PNG and SVG images through <img>: logo.html only. */
const IMG_ALLOWED = ['layouts/_partials/logo.html'];

/* B13. Selectors the templates do not spell out, and why. */
const CHROMA_CLASSES = new Set(
  // Emitted by Hugo's highlighter (markup.highlight in hugo.toml): the line table, line numbers, the highlighted
  // line and the comment tokens. The class names are Chroma's, not ours.
  ['chroma', 'hl', 'ln', 'lnt', 'lntd', 'lntable', 'lnlinks', 'line', 'c', 'ch', 'cm', 'c1', 'cs', 'cp', 'cpf', 'sd', 'ge']);
/* Classes a partial builds from a parameter (`btn--{{ $kind }}`). A value is listed only if its partial still builds
   the class with that prefix; the check below reads the partial, so this list cannot go stale unnoticed. */
const PARTIAL_VARIANTS = [
  { file: 'layouts/_partials/button.html', prefix: 'btn--', values: ['primary', 'secondary'], why: 'kind' },
  { file: 'layouts/_partials/link.html', prefix: 'link--', values: ['arrow', 'external'], why: 'kind' },
  { file: 'layouts/_partials/section.html', prefix: 'section--', values: ['quiet', 'tint'], why: 'ground' },
  { file: 'layouts/_partials/card.html', prefix: 'card--', values: ['product', 'link', 'feed', 'accent', 'dark'], why: 'kind' },
  { file: 'layouts/_partials/icon.html', prefix: 'icon--', values: ['s', 'm', 'xl'], why: 'size, built with printf' },
  { file: 'layouts/_partials/logo.html', prefix: 'logo--', values: ['header', 'product', 'footer'], why: 'height' },
];

/* B1. One definition each (type roles in 02-type.css do not count, see below). */
const SINGLE_DEFINITION = ['.btn', '.card', '.table-card', '.code-block', '.section'];

/* B2. These partials are components and open with a comment block that lists their keys. */
const COMPONENT_PARTIALS = ['button', 'new-tab-note', 'link', 'icon', 'logo', 'card', 'section', 'prose', 'code-block', 'footer-col',
  'feed-item', 'page-head', 'subnav'];

/* ------------------------------------------------------------------ files */

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, exts, out);
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}
const rel = (p) => relative(ROOT, p).split(sep).join('/');
const read = (p) => readFileSync(p, 'utf8');
const blankKeepNewlines = (m) => m.replace(/[^\n]/g, ' ');

/** Template text without its comments (Hugo and HTML), same length and same lines, so a line number is true and a
 * word that only appears in documentation is not a use. */
function noTemplateComments(s) {
  return s
    .replace(/\{\{-?\s*\/\*[\s\S]*?\*\/\s*-?\}\}/g, blankKeepNewlines)
    .replace(/<!--[\s\S]*?-->/g, blankKeepNewlines);
}
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

const templateFiles = walk(join(ROOT, 'layouts'), ['.html', '.xml', '.txt']).map(rel);
const contentFiles = walk(join(ROOT, 'content'), ['.md', '.html']).map(rel);
const cssFiles = walk(join(ROOT, 'assets/css'), ['.css']).map(rel);
const jsFiles = walk(join(ROOT, 'assets/js'), ['.js']).map(rel);

/** Find every match of `re` (global) in the comment-free text of each file and report it. */
function scan(files, re, rule, message, allowed = () => false, { keepComments = false } = {}) {
  for (const f of files) {
    const raw = read(join(ROOT, f));
    const text = keepComments ? raw : noTemplateComments(raw);
    for (const m of text.matchAll(re)) {
      if (allowed(f, m)) continue;
      fail(f, lineOf(text, m.index), rule, message(m));
    }
  }
}

/* ------------------------------------------------------------------ CSS parser */
/* Enough CSS for these files: comments, strings, at-rules with blocks (layer, media, container, supports), rules and
   declarations. It does not handle native nesting, which these files do not use. */

function parseCss(file) {
  const src = read(join(ROOT, file));
  const noComments = src.replace(/\/\*[\s\S]*?\*\//g, blankKeepNewlines);
  const blank = noComments.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (m) => m[0] + ' '.repeat(m.length - 2) + m[0]);
  const rules = [];   // { selector, at: [names], line }
  const decls = [];   // { selector, at, prop, value, rawValue, line }
  const stack = [];   // { kind: 'at'|'rule', name, selector }
  let seg = 0;
  let paren = 0;
  const firstText = (a, b) => {
    const s = blank.slice(a, b);
    return a + (s.length - s.trimStart().length);
  };
  const atNames = () => stack.filter((s) => s.kind === 'at').map((s) => s.name);
  const flush = (a, b) => {
    const top = stack[stack.length - 1];
    if (!top || top.kind !== 'rule') return;
    const text = blank.slice(a, b);
    if (!text.trim()) return;
    const colon = text.indexOf(':');
    if (colon < 0) return;
    const start = firstText(a, b);
    decls.push({
      selector: top.selector,
      at: atNames(),
      prop: text.slice(0, colon).trim(),
      value: text.slice(colon + 1),
      rawValue: noComments.slice(a + colon + 1, b),
      line: lineOf(blank, start),
    });
  };
  for (let i = 0; i < blank.length; i++) {
    const c = blank[i];
    if (c === '(') { paren++; continue; }
    if (c === ')') { paren--; continue; }
    if (paren > 0) continue;
    if (c === '{') {
      const prelude = blank.slice(seg, i).trim();
      if (prelude.startsWith('@')) {
        stack.push({ kind: 'at', name: prelude.slice(1).split(/[\s(]/)[0], prelude });
      } else {
        stack.push({ kind: 'rule', selector: prelude });
        rules.push({ selector: prelude, at: atNames(), line: lineOf(blank, firstText(seg, i)) });
      }
      seg = i + 1;
    } else if (c === '}') {
      flush(seg, i);
      stack.pop();
      seg = i + 1;
    } else if (c === ';') {
      flush(seg, i);
      seg = i + 1;
    }
  }
  return { file, rules, decls };
}

const css = cssFiles.map(parseCss);

/* ------------------------------------------------------------------ B5 colours and lengths */

const NAMED_COLOURS = ('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown ' +
  'burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod ' +
  'darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
  'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue ' +
  'firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
  'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
  'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
  'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid ' +
  'mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream ' +
  'mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise ' +
  'palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown ' +
  'salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan ' +
  'teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen').split(' ');
const NAMED_RE = new RegExp(`(?<![\\w-])(${NAMED_COLOURS.join('|')})(?![\\w-])`, 'gi');
const COLOUR_FN_RE = /(?<![\w-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/gi;
const HEX_RE = /#[0-9a-fA-F]{3,8}(?![\w-])/g;
const LENGTH_RE = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)(px|rem|em|ch)(?![\w%])/gi;

const literalUsed = new Map();
for (const { file, decls } of css) {
  for (const d of decls) {
    // url(...) and var(--name) hold no value of their own
    const v = d.value.replace(/url\([^)]*\)/g, '').replace(/var\(\s*--[\w-]+/g, 'var(');
    for (const m of v.matchAll(HEX_RE)) {
      fail(file, d.line, 'B5', `raw colour ${m[0]} in "${d.prop}". Use a colour token`);
    }
    for (const m of v.matchAll(COLOUR_FN_RE)) fail(file, d.line, 'B5', `raw colour function ${m[1]}() in "${d.prop}". Use a colour token`);
    for (const m of v.matchAll(NAMED_RE)) fail(file, d.line, 'B5', `named colour "${m[1]}" in "${d.prop}". Use a colour token`);
    for (const m of v.matchAll(LENGTH_RE)) {
      const listed = NO_TOKEN_LITERALS.find((e) => e.file === file && e.value === m[0]);
      if (listed && !literalUsed.has(listed)) literalUsed.set(listed, d.line);
      const ok = listed || (m[0] === '1px' || m[0] === '-1px'
        ? ONE_PX.some((e) => e.file === file && d.selector.split(',').map((s) => s.trim()).includes(e.selector))
        : false);
      if (!ok) fail(file, d.line, 'B5', `raw length ${m[0]} in "${d.prop}". Use a size or space token. A value with no token is a literal in its one component rule with a "no package token" comment, listed in NO_TOKEN_LITERALS (tests/rules.mjs), FRONTEND-RULES and the proposal (a width in @media or @container is allowed)`);
    }
  }
}

for (const e of NO_TOKEN_LITERALS) {
  if (!literalUsed.has(e)) { fail(e.file, 0, 'B5', `NO_TOKEN_LITERALS lists ${e.value} and the file no longer holds it. Remove the entry (and its rows in the docs)`); continue; }
  // the comment sits in the 8 lines above the declaration (or on it)
  const lines = read(join(ROOT, e.file)).split('\n');
  const at = literalUsed.get(e);
  if (!/no package token/i.test(lines.slice(Math.max(0, at - 9), at).join('\n'))) fail(e.file, at, 'B5', `${e.value} has no "no package token" comment above it`);
}

/* B5. No invented tokens. A custom property declared in the site's CSS must be in LOCAL_PROPERTIES, and the old gap properties never are.
   Every var(--x) in the site's CSS and templates must name a property the design system theme files in assets/ds define
   (or a local one above). The defined names are read from the theme files, so a typo or an invented name fails. */
const dsFiles = walk(join(ROOT, 'assets/ds'), ['.css']).map(rel).filter((f) => !f.endsWith('fonts.css'));
const defined = new Set();
for (const f of dsFiles) for (const m of read(join(ROOT, f)).matchAll(/^\s*(--[\w-]+)\s*:/gm)) defined.add(m[1]);
if (defined.size < 100) fail('assets/ds', 0, 'B5', `only ${defined.size} custom properties found in the theme files; the check cannot trust that`);
const isLocal = (n) => LOCAL_PROPERTIES.includes(n) || LOCAL_PROPERTY_PREFIXES.some((p) => n.startsWith(p));
for (const { file, decls } of css) {
  for (const d of decls) {
    if (d.prop.startsWith('--') && !isLocal(d.prop)) {
      fail(file, d.line, 'B5', `custom property ${d.prop} declared. ${d.prop.startsWith(GAP_PREFIX) ? 'the gap properties are gone: ' : ''}no invented tokens. Use a design system token, or a literal in the one rule with a "no package token" comment`);
    }
  }
}
const usedVars = new Map();
const noteVars = (f, text) => { for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) if (!usedVars.has(m[1])) usedVars.set(m[1], `${f}:${lineOf(text, m.index)}`); };
for (const f of cssFiles) noteVars(f, read(join(ROOT, f)).replace(/\/\*[\s\S]*?\*\//g, blankKeepNewlines));
for (const f of [...templateFiles, ...jsFiles]) noteVars(f, f.endsWith('.js') ? read(join(ROOT, f)).replace(/\/\*[\s\S]*?\*\//g, blankKeepNewlines) : noTemplateComments(read(join(ROOT, f))));
for (const [name, where] of usedVars) {
  if (!defined.has(name) && !isLocal(name)) {
    const [f, l] = where.split(/:(?=\d+$)/);
    fail(f, l, 'B5', `var(${name}) is not defined in the design system theme files (assets/ds). No invented tokens`);
  }
}

/* ------------------------------------------------------------------ B6 font properties */

const FONT_PROP_RE = /^(font|font-family|font-size|font-weight|line-height|letter-spacing)$/;
for (const { file, decls } of css) {
  if (FONT_FILES.includes(file)) continue;
  for (const d of decls) {
    if (FONT_PROP_RE.test(d.prop)) fail(file, d.line, 'B6', `"${d.prop}" outside 02-type.css. Add the selector to a role there`);
  }
}

/* The site has one face, IBM Plex Sans Variable (decided 27 November 2026). Nothing may name another family, a generic
   fixed-width keyword, a gap token for one, or ship a font file other than Plex. The words are assembled here so this
   file does not itself contain them. */
const FIXED_WIDTH = new RegExp(`${'mono'}${'space'}|${'jet'}${'brains'}|(?<![a-z])${'mono'}(?![a-z])|ui-${'mono'}|sfmono|menlo|consolas|courier`, 'i');
const typeSources = [...cssFiles, ...jsFiles, ...templateFiles, 'assets/ds/fonts.css', 'hugo.toml'];
for (const f of typeSources) {
  const text = read(join(ROOT, f));
  const stripped = f.endsWith('.css') || f.endsWith('.js') ? text.replace(/\/\*[\s\S]*?\*\//g, blankKeepNewlines) : text;
  for (const m of stripped.matchAll(new RegExp(FIXED_WIDTH.source, 'gi'))) {
    fail(f, lineOf(stripped, m.index), 'B6', `"${m[0]}": the site uses one font, IBM Plex Sans Variable. No fixed-width face, keyword, token or font file. Use font-variant-numeric: tabular-nums where figures must line up`);
  }
}
const FONT_DIR = join(ROOT, 'static/fonts');
if (existsSync(FONT_DIR)) {
  for (const name of readdirSync(FONT_DIR)) {
    // the font file, and the text of its licence beside it, both named after the face
    if (!/^ibm-plex-sans-variable/.test(name)) fail(`static/fonts/${name}`, 0, 'B6', 'a font file that is not IBM Plex Sans Variable. The site uses one font');
  }
}

/* ------------------------------------------------------------------ B8 style, B4 content */

const STYLE_ATTR_RE = /(?<![\w$.:-])style\s*=\s*(["'{]|\{\{)/g;
const STYLE_TAG_RE = /<style[\s>]/gi;
scan([...templateFiles, ...contentFiles], STYLE_ATTR_RE, 'B8', () => 'inline style= attribute. Use a component class or modifier');
scan([...templateFiles, ...contentFiles], STYLE_TAG_RE, 'B8', () => '<style> element. Put the CSS in assets/css');
scan(contentFiles, /\bclass\s*=\s*["']/g, 'B4', () => 'class= in Markdown. Content carries no presentation; use front matter, data or a shortcode');

/* ------------------------------------------------------------------ B9 icons */

scan([...templateFiles, ...contentFiles], /<svg[\s>]/gi, 'B9', () => 'raw <svg>. Use partials/icon.html with a Tabler file from assets/icons/',
  (f) => f === 'layouts/_partials/icon.html');

const GLYPH_RE = /[→←↗↘⋮›»▸•]/g;
scan(templateFiles, GLYPH_RE, 'B9', (m) => `text glyph "${m[0]}" used as an icon. Use partials/icon.html or link.html (--arrow, --external)`);
for (const { file, decls } of css) {
  for (const d of decls) {
    if (d.prop !== 'content') continue;
    for (const m of d.rawValue.matchAll(GLYPH_RE)) fail(file, d.line, 'B9', `text glyph "${m[0]}" in CSS content. Use a Tabler icon mask`);
  }
}

/* ------------------------------------------------------------------ B10 buttons, B1 wrap and images */

const BTN_CLASS_RE = /class\s*=\s*["'][^"']*(?<![\w-])btn(?![\w-])/g;
scan([...templateFiles, ...contentFiles], BTN_CLASS_RE, 'B10', () => 'a hand-written button class. Use partials/button.html (or add the file to BTN_ALLOWED in tests/rules.mjs with a reason, if it is a <button> that is not a link)',
  (f) => BTN_ALLOWED.some((a) => a.file === f));

const WRAP_RE = /class\s*=\s*["'][^"']*(?<![\w-])wrap(?![\w-])/g;
scan([...templateFiles, ...contentFiles], WRAP_RE, 'B1', () => 'class="wrap" written by hand. A section comes from partials/section.html',
  (f) => WRAP_ALLOWED.includes(f));

for (const f of [...templateFiles, ...contentFiles]) {
  if (IMG_ALLOWED.includes(f)) continue;
  const text = noTemplateComments(read(join(ROOT, f)));
  for (const m of text.matchAll(/<img\b[^>]*>/gi)) {
    if (/\.(png|svg)\b/i.test(m[0])) fail(f, lineOf(text, m.index), 'B1', '.png or .svg inserted with <img>. Logos come from partials/logo.html, icons from icon.html');
  }
  if (/<img\b/i.test(text)) {
    for (const m of text.matchAll(/["'`][^"'`\s]*\.(png|svg)["'`]/gi)) {
      fail(f, lineOf(text, m.index), 'B1', `${m[0]} named in a file that writes <img>. Logos come from partials/logo.html`);
    }
  }
}
for (const f of contentFiles) {
  const text = read(join(ROOT, f));
  for (const m of text.matchAll(/!\[[^\]]*\]\([^)]*\.(png|svg)[^)]*\)/gi)) fail(f, lineOf(text, m.index), 'B1', 'a .png or .svg image in Markdown');
}

/* ------------------------------------------------------------------ B1 one definition per component */

for (const sel of SINGLE_DEFINITION) {
  const found = [];
  for (const { file, rules } of css) {
    // 02-type.css lists the selector to give it its type role (B6 puts every font property there). That is not a
    // second definition of the component.
    if (file === 'assets/css/02-type.css') continue;
    for (const r of rules) {
      if (r.at.some((a) => ['media', 'container', 'supports'].includes(a))) continue;
      if (r.selector.split(',').map((s) => s.trim()).includes(sel)) found.push(`${file}:${r.line}`);
    }
  }
  if (found.length > 1) {
    fail(found[1].split(':')[0], found[1].split(':')[1], 'B1', `${sel} is defined ${found.length} times (${found.join(', ')}). One component, one definition`);
  }
  if (found.length === 0) fail('assets/css', 0, 'B1', `${sel} has no definition. Remove it from SINGLE_DEFINITION in tests/rules.mjs if the component is gone`);
}

/* ------------------------------------------------------------------ B13 selectors with no use */

const tokens = new Set();
const addTokens = (text) => { for (const m of text.matchAll(/[\w-]+/g)) tokens.add(m[0]); };
for (const f of templateFiles) addTokens(noTemplateComments(read(join(ROOT, f))));
for (const f of jsFiles) addTokens(read(join(ROOT, f)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''));
addTokens(read(join(ROOT, 'hugo.toml')).replace(/#.*$/gm, ''));
for (const f of contentFiles) for (const m of read(join(ROOT, f)).matchAll(/class\s*=\s*["']([^"']*)["']/g)) addTokens(m[1]);

for (const v of PARTIAL_VARIANTS) {
  const p = join(ROOT, v.file);
  const text = existsSync(p) ? noTemplateComments(read(p)) : '';
  if (!text.includes(`${v.prefix}{{`) && !text.includes(`${v.prefix}%s`)) fail(v.file, 1, 'B13', `PARTIAL_VARIANTS in tests/rules.mjs says this template builds "${v.prefix}<value>" classes and it does not. Update the list`);
}
const variantClasses = new Set(PARTIAL_VARIANTS.flatMap((v) => v.values.map((x) => v.prefix + x)));

const seen = new Set();
for (const { file, rules } of css) {
  for (const r of rules) {
    const sel = r.selector.replace(/\[[^\]]*\]/g, '');
    for (const m of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
      const name = m[1];
      if (seen.has(name)) continue;
      seen.add(name);
      if (tokens.has(name) || CHROMA_CLASSES.has(name) || variantClasses.has(name)) continue;
      fail(file, r.line, 'B13', `.${name} is not used in layouts, content or assets/js. Delete the rule (or list it in tests/rules.mjs with a reason)`);
    }
  }
}

/* ------------------------------------------------------------------ B2 comment blocks */

for (const name of COMPONENT_PARTIALS) {
  const f = `layouts/_partials/${name}.html`;
  if (!existsSync(join(ROOT, f))) { fail(f, 1, 'B2', 'a component partial is missing. Fix COMPONENT_PARTIALS in tests/rules.mjs or restore the file'); continue; }
  const text = read(join(ROOT, f));
  if (!/^\s*\{\{-?\s*\/\*/.test(text)) fail(f, 1, 'B2', 'the partial does not open with a comment block that lists its keys and defaults');
}

/* ------------------------------------------------------------------ result */

if (failures.length) {
  console.error(`\nrules: ${failures.length} violation${failures.length === 1 ? '' : 's'} (rule numbers are part B of docs/FRONTEND-RULES.md)\n`);
  for (const f of failures) console.error(`  ${f}`);
  console.error('');
  process.exit(1);
}
console.log(`rules: ${cssFiles.length} CSS files, ${templateFiles.length} templates, ${contentFiles.length} content files, ${jsFiles.length} scripts. No violations.`);
