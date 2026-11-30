/**
 * One design, checked in the browser (docs/FRONTEND-RULES.md, B1 and B6). The same element type has to compute to the
 * same style on every page, so a page that sets its own heading, card or button cannot go unseen.
 *
 *   - "same style" tests: one test per viewport that visits every page and groups what it finds by element type.
 *     Each group must hold exactly one set of computed values. A dark section changes the colours by design (the dark
 *     scope), so colour is grouped by surface (light or dark), never ignored.
 *   - per page tests: only IBM Plex Sans Variable (every text element, every registered font), no icon font and no image icon, every new-tab link says so, no sideways
 *     scroll. They run at both viewports of the config (1440 and the phone).
 *
 * Set CONSISTENCY_TABLE=1 to print the computed values of Home, Downloads, Runtimes, Blog and About.
 */
import { test, expect, pages, horizontalOverflow } from './fixtures.mjs';

const FONT = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'fontStyle'];
const TEXT = [...FONT, 'color'];
const LINK = [...TEXT, 'textDecorationLine', 'textDecorationThickness', 'textUnderlineOffset'];
const BOX = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopLeftRadius', 'borderTopRightRadius',
  'borderBottomLeftRadius', 'borderBottomRightRadius'];
const BUTTON = [...FONT, 'color', 'backgroundColor', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderTopLeftRadius',
  'minHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'columnGap'];

/**
 * What to compare. `selector` finds the elements, `skip` removes some, `by` adds a part to the group name (read from
 * the element: a class prefix or the tag), `props` are the computed properties that must be equal inside a group. `surface` splits the group by
 * the light page or the dark scope.
 */
const PROBES = [
  // The home hero headline is the one heading that is not the page h1.
  { name: 'h1', selector: 'main h1', skip: '.hero__title', props: TEXT, surface: true },
  // A card title is an h2 or h3 by outline and one role by design (checked as 'card title').
  { name: 'h2', selector: 'main h2', skip: '.card__title', props: TEXT, surface: true },
  { name: 'h3', selector: 'main h3', skip: '.card__title', props: TEXT, surface: true },
  { name: 'p (prose, section intro): font', selector: '.prose p, .section-head p:not(.eyebrow)', props: FONT },
  { name: 'p in prose', selector: '.prose p', props: TEXT, surface: true },
  { name: 'p in section intro', selector: '.section-head p:not(.eyebrow)', props: TEXT, surface: true },
  { name: 'li', selector: '.prose li, .list li', props: TEXT, surface: true },
  { name: 'link', selector: 'main a.link', by: { prefix: 'link--' }, props: LINK, surface: true },
  { name: 'button', selector: 'a.btn, button.btn', by: { prefix: 'btn--' }, props: BUTTON, surface: true },
  { name: 'card box (all kinds)', selector: '.card', props: BOX },
  { name: 'card surface', selector: '.card', by: { prefix: 'card--' }, props: ['boxShadow', 'backgroundColor', 'borderTopWidth'], surface: true },
  { name: 'card title', selector: '.card__title', props: TEXT, surface: true },
  { name: 'table card', selector: '.table-card', props: ['borderTopLeftRadius', 'boxShadow', 'backgroundColor'] },
  { name: 'table card cell', selector: '.table-card td, .table-card th', by: { tag: true, closest: '.table-card', prefix: 'table-card--' }, props: [...TEXT, 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] },
  { name: 'code block', selector: '.code-block', props: ['borderTopLeftRadius', 'backgroundColor', 'color'], surface: true },
  { name: 'code block text', selector: '.code-block pre', props: [...FONT, 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] },
  { name: 'tag', selector: '.tag', props: TEXT, surface: true },
  { name: 'section head eyebrow', selector: '.section-head .eyebrow', props: TEXT, surface: true },
  { name: 'nav link', selector: '.masthead__list .nav-item:not(.nav-item--version):not(.nav-item--github) > a:not([aria-current])', props: [...FONT, 'color', 'textDecorationLine'] },
];

/** Run the probes in the page. Returns, per group, the values and a short name of an element that has them. */
async function measure(page) {
  return page.evaluate((probes) => {
    const out = {};
    const kindOf = (el, prefix) => [...el.classList].filter((c) => c.startsWith(prefix)).sort().join('+') || 'base';
    for (const p of probes) {
      const by = p.by ? (el) => [p.by.tag ? el.tagName.toLowerCase() : null,
        p.by.prefix ? kindOf(p.by.closest ? el.closest(p.by.closest) : el, p.by.prefix) : null].filter(Boolean).join(' ') : null;
      for (const el of document.querySelectorAll(p.selector)) {
        if (p.skip && el.matches(p.skip)) continue;
        const cs = getComputedStyle(el);
        const values = {};
        for (const prop of p.props) values[prop] = cs[prop];
        // the first family only: the fallbacks after it are not what the eye sees
        if ('fontFamily' in values) values.fontFamily = values.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        let name = p.name;
        if (by) name += ` [${by(el)}]`;
        if (p.surface) name += el.closest('.theme-payaraCommunityDark') ? ' on dark' : ' on light';
        const label = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}: ${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}`;
        (out[name] ??= []).push({ values, label });
      }
    }
    return out;
  }, PROBES);
}

test.describe('the same element looks the same on every page', () => {
  test('computed styles agree across all pages', async ({ page }, info) => {
    test.setTimeout(180_000);
    // group name -> JSON of values -> [{ path, label }]
    const groups = new Map();
    const table = new Map(); // group -> page -> values of the first element
    for (const path of pages) {
      await page.goto(path, { waitUntil: 'load' });
      const found = await measure(page);
      for (const [name, items] of Object.entries(found)) {
        const g = groups.get(name) ?? new Map();
        groups.set(name, g);
        for (const { values, label } of items) {
          const key = JSON.stringify(values);
          const list = g.get(key) ?? [];
          if (list.length < 3) list.push({ path: `/${path}`, label });
          g.set(key, list);
        }
        const t = table.get(name) ?? {};
        t[path] = items[0].values;
        table.set(name, t);
      }
    }

    if (process.env.CONSISTENCY_TABLE && info.project.name === 'desktop') printTable(table);

    const problems = [];
    for (const [name, g] of groups) {
      if (g.size <= 1) continue;
      const lines = [...g.entries()].map(([key, who]) => `    ${who.map((w) => `${w.path} ${w.label}`).join(' | ')}\n      ${shortDiff(JSON.parse(key), JSON.parse([...g.keys()][0]))}`);
      problems.push(`${name}: ${g.size} different styles\n${lines.join('\n')}`);
    }
    expect(problems, `an element type is styled differently on different pages:\n${problems.join('\n')}`).toEqual([]);
    // Equal is not enough: every card could move together. The reference card is the design system's own values.
    const ref = await page.evaluate(() => {
      const probe = document.createElement('div');
      const phone = matchMedia('(width < 48rem)').matches;
      probe.style.cssText = `position:absolute;visibility:hidden;padding:var(--space-container-inset-${phone ? 'm' : 'l'});border-radius:var(--borderradius-container-l)`;
      document.body.append(probe);
      const cs = getComputedStyle(probe);
      const out = { pad: cs.paddingTop, radius: cs.borderTopLeftRadius };
      probe.remove();
      return out;
    });
    for (const key of groups.get('card box (all kinds)').keys()) {
      const v = JSON.parse(key);
      expect({ pad: v.paddingTop, radius: v.borderTopLeftRadius }, 'the card is the reference card (padding and radius tokens)').toEqual(ref);
    }
    // The probes must have found something, or an empty page set would pass for nothing.
    for (const probe of ['h1 on dark', 'h2 on light', 'button', 'card box (all kinds)', 'table card', 'code block', 'nav link']) {
      expect([...groups.keys()].some((n) => n.startsWith(probe)), `no element found for "${probe}"`).toBe(true);
    }
  });
});

function shortDiff(a, base) {
  const d = Object.keys(a).filter((k) => a[k] !== base[k]).map((k) => `${k}=${a[k]}`);
  return d.length ? `differs from the first group in: ${d.join(', ')}` : '(the first group)';
}

function printTable(table) {
  const cols = ['', 'downloads/', 'runtimes/', 'blog/', 'about/'];
  const names = { '': 'Home', 'downloads/': 'Downloads', 'runtimes/': 'Runtimes', 'blog/': 'Blog', 'about/': 'About' };
  const cell = (v) => {
    if (!v) return '-';
    const bits = [];
    if (v.fontSize) bits.push(`${v.fontFamily.replace('IBM Plex Sans Variable', 'Plex')} ${v.fontSize}/${v.fontWeight}/${v.lineHeight}`);
    if (v.paddingTop) bits.push(`pad ${v.paddingTop} ${v.paddingLeft}`);
    if (v.borderTopLeftRadius) bits.push(`r ${v.borderTopLeftRadius}`);
    if (v.boxShadow) bits.push(v.boxShadow === 'none' ? 'no shadow' : 'shadow');
    if (v.color) bits.push(v.color);
    return bits.join(', ');
  };
  const rows = [['element', ...cols.map((c) => names[c])]];
  for (const [name, t] of [...table.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    rows.push([name, ...cols.map((c) => cell(t[c]))]);
  }
  console.log('\nCOMPUTED STYLE TABLE (first element of each group per page, 1440 wide)\n');
  for (const r of rows) console.log(r.join(' | '));
  console.log('');
}

// One font for everything: no fixed-width face for code, commands, versions, file names or the terminal.
const FAMILIES = ['IBM Plex Sans Variable'];

test.describe('every page', () => {
  for (const path of pages) {
    test(`/${path} uses only IBM Plex Sans Variable and no icon font or image icon`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'load' });
      const report = await page.evaluate((families) => {
        const bad = [];
        const first = (s) => s.split(',')[0].replace(/["']/g, '').trim();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (!n.nodeValue.trim()) continue;
          const el = n.parentElement;
          if (!el || seen.has(el) || el.closest('script, style, noscript, template')) continue;
          seen.add(el);
          const fam = first(getComputedStyle(el).fontFamily);
          if (new RegExp(`${'mono'}${'space'}|(?<![a-z])${'mono'}(?![a-z])|courier|consolas|menlo`, 'i').test(getComputedStyle(el).fontFamily)) bad.push(`fixed-width fallback in font-family "${getComputedStyle(el).fontFamily}" on <${el.tagName.toLowerCase()} class="${el.className}">`);
          if (!families.includes(fam)) bad.push(`font-family "${fam}" on <${el.tagName.toLowerCase()} class="${el.className}">`);
          if (/[\uE000-\uF8FF]/.test(n.nodeValue)) bad.push(`private-use glyph in text of <${el.tagName.toLowerCase()} class="${el.className}">`);
        }
        for (const el of document.body.querySelectorAll('*')) {
          for (const pseudo of ['::before', '::after']) {
            const c = getComputedStyle(el, pseudo).content;
            if (/[\uE000-\uF8FF]/.test(c)) bad.push(`private-use glyph in ${pseudo} of <${el.tagName.toLowerCase()} class="${el.className}">`);
          }
          if (typeof el.className === 'string' && /(^|\s)(fa|fas|far|fab|material-icons|glyphicon|bi|ti)(\s|-|$)/.test(el.className)) {
            bad.push(`icon font class "${el.className}" on <${el.tagName.toLowerCase()}>`);
          }
        }
        // An image that is an icon: a small PNG or SVG. (The logo is a wide webp and never matches.)
        for (const img of document.images) {
          const src = img.currentSrc || img.src;
          const r = img.getBoundingClientRect();
          if (/\.(svg|png|ico)(\?|$)/i.test(src) && !img.closest('.logo')) bad.push(`image icon ${src} (${Math.round(r.width)}x${Math.round(r.height)})`);
        }
        for (const el of document.querySelectorAll('i, [style*="background-image"]')) {
          if (el.tagName === 'I' || /url\(/.test(el.getAttribute('style') || '')) bad.push(`<${el.tagName.toLowerCase()}> used as an icon or image`);
        }
        // Every font the page registers must be Plex.
        const registered = [...new Set([...document.fonts].map((f) => f.family.replace(/["']/g, '')))];
        for (const f of registered) if (!families.some((x) => x.toLowerCase() === f.toLowerCase())) bad.push(`@font-face family "${f}"`);
        return { bad, registered, plex: document.fonts.check('16px "IBM Plex Sans Variable"') };
      }, FAMILIES);
      expect(report.bad, 'fonts and icons').toEqual([]);
      expect(report.plex, 'IBM Plex Sans Variable is available').toBe(true);
    });

    test(`/${path} says every new-tab link opens in a new tab`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'load' });
      const missing = await page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')]
        .filter((a) => ![...a.querySelectorAll('.visually-hidden')].some((n) => /\(opens in a new tab\)/.test(n.textContent)))
        .map((a) => `${a.getAttribute('href')} "${(a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30)}"`));
      expect(missing, 'a[target=_blank] without the hidden "(opens in a new tab)" text').toEqual([]);
    });

    test(`/${path} has no sideways scroll`, async ({ page }, info) => {
      await page.goto(path, { waitUntil: 'load' });
      const width = page.viewportSize().width;
      expect(await horizontalOverflow(page), `sideways scroll at ${width}px (${info.project.name})`).toBeLessThanOrEqual(1);
    });
  }
});

// Large text on a phone: a visitor who doubles the browser's text size must still read every page without scrolling
// sideways. The root font size is doubled with a style tag, which is what the browser setting does to every rem.
const FIVE_PAGES = ['', 'downloads/', 'runtimes/', 'blog/', 'about/'];
test.describe('200% text on a phone', () => {
  for (const path of FIVE_PAGES) {
    test(`/${path} has no sideways scroll at 390px with the root font size doubled`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'sets its own 390px viewport, once');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path, { waitUntil: 'load' });
      await page.addStyleTag({ content: 'html { font-size: 200%; }' });
      await page.evaluate(() => document.fonts.ready);
      const report = await page.evaluate(() => {
        const d = document.documentElement;
        const wide = [...document.body.querySelectorAll('*')]
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ el, r }) => r.width > 0 && r.right > d.clientWidth + 1 && !el.closest('.rail__track, .subnav ul, .table-card, pre, .visually-hidden, canvas'))
          .slice(0, 6)
          .map(({ el, r }) => `<${el.tagName.toLowerCase()} class="${el.className}"> right edge ${Math.round(r.right)}px`);
        return { over: d.scrollWidth - d.clientWidth, wide };
      });
      expect(report.over, `sideways scroll at 390px and 200% text. Elements past the edge: ${report.wide.join('; ')}`).toBeLessThanOrEqual(1);
    });
  }
});
