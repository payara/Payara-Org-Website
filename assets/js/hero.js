// Home hero: the fish drawn in code glyphs on the dark field, wiped by a scanline into a terminal that types two
// commands and starts the server, and at the end the glyphs give way to the real session, which is text you can
// select. One classic script: no library, no module, no build step.
//
// It plays on time, not on scroll. Nothing on the page depends on it: without it, or under reduced motion, the
// poster text in the markup is the picture and the real session is shown as written.
//
// The field: one level per cell, a glyph per level from a density ramp, and each cell
// easing toward its target by a random share at most 45 times a second. Two canvases: the field (the glyph grid of
// the posters) and the type (the terminal's own character boxes, read from the real session, so the drawn letters
// sit exactly where the real ones will appear).
(function () {
'use strict';

// ---------------------------------------------------------------------------
// Lifecycle helpers: reduced motion, pause when hidden or off screen, a pause control, a capped pixel ratio,
// colours and durations read from tokens.
// ---------------------------------------------------------------------------
// Reduced motion, or a phone (below 48rem, the same width as the story rules of 04-hero.css): no story, the poster stands still.
const REDUCE_QUERY = '(prefers-reduced-motion: reduce), (width < 48rem)';
const PAUSE_KEY = 'payara-hero-paused';
const MAX_PIXEL_RATIO = 2;

const prefersReducedMotion = () => matchMedia(REDUCE_QUERY).matches;

// Resolve a token to a colour string the canvas can use, by letting the browser compute it.
function tokenColor(el, name) {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  probe.style.color = `var(${name})`;
  el.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

// Durations come from the motion tokens: "300ms" or "0.3s" to milliseconds.
function tokenMs(el, name) {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000;
}

// Resolves after the first contentful paint, then at the next idle moment, so the work never delays the headline.
const FCP_FALLBACK_MS = 3000; // browsers without paint timing: start anyway after this
const afterFirstPaint = () => new Promise((resolve) => {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(resolve, { timeout: 500 }) : setTimeout(resolve, 0));
  if (performance.getEntriesByName('first-contentful-paint').length) { idle(); return; }
  let done = false;
  const finish = () => { if (!done) { done = true; idle(); } };
  try {
    const po = new PerformanceObserver((list) => {
      if (list.getEntriesByName('first-contentful-paint').length) { po.disconnect(); finish(); }
    });
    po.observe({ type: 'paint', buffered: true });
  } catch { /* no paint timing: the fallback below starts the work */ }
  setTimeout(finish, FCP_FALLBACK_MS);
});

// Sizes a canvas to its box with a capped pixel ratio, and keeps it sized.
function fitCanvas(canvas, onResize) {
  const apply = () => {
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    onResize?.({ width, height, ratio });
  };
  const ro = new ResizeObserver(apply);
  ro.observe(canvas);
  apply();
}

// The animation loop. It runs only while the root is on screen, the tab is visible, the visitor has not paused it,
// and reduced motion is off. Under reduced motion it never loops: the poster text is the picture.
function createLoop({ root, frame, toggle }) {
  let raf = 0;
  let last = 0;
  let elapsed = 0;
  let onScreen = true;
  let userPaused = readPaused();
  let running = false;

  const tick = (now) => {
    const delta = last ? Math.min(now - last, 100) : 0;
    last = now;
    elapsed += delta;
    frame(elapsed, delta);
    raf = requestAnimationFrame(tick);
  };

  const shouldRun = () => onScreen && !document.hidden && !userPaused && !prefersReducedMotion();

  const sync = () => {
    const want = shouldRun();
    if (want && !running) {
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    } else if (!want && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
    if (toggle) {
      toggle.hidden = prefersReducedMotion();
      toggle.setAttribute('aria-pressed', String(userPaused));
    }
  };

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(root);
  document.addEventListener('visibilitychange', sync);
  matchMedia(REDUCE_QUERY).addEventListener('change', sync);
  toggle?.addEventListener('click', () => { userPaused = !userPaused; writePaused(userPaused); sync(); });

  sync();

  // Draws one frame while stopped, for example after a resize cleared the canvas while paused or off screen.
  const invalidate = () => { if (!running && !prefersReducedMotion()) frame(elapsed, 0); };

  return { get running() { return running; }, invalidate };
}

function readPaused() { try { return localStorage.getItem(PAUSE_KEY) === '1'; } catch { return false; } }
function writePaused(paused) { try { localStorage.setItem(PAUSE_KEY, paused ? '1' : '0'); } catch { /* storage blocked: the choice lasts for this page only */ } }


// The story plays on its own once the hero is on screen: the fish ripples for HOLD_MS, then the story runs for STORY_MS.
// It does not follow the scroll. The shares below are of STORY_MS.
const HOLD_MS = 1800;
const STORY_MS = 9000;
const RIPPLE_END = 0.05; // the idle ripple has faded once the reader is a twentieth of the way in
const WIPE = [0.04, 0.34]; // the scanline crosses the stage: terminal above it, fish below
const TYPE = [0.36, 0.86]; // the commands type and the domain starts
const RESOLVE = [0.88, 0.97]; // the drawn session gives way to the real one

const STEP_MS = 1000 / 45; // glyph levels step at most 45 times a second, the reference's update rate
const MAX_STEPS = 3; // after a stall, catch up this many steps at most
const FIELD_SETTLE = 0.2; // per step a field cell moves a random share, up to this, of the way to its target: the shimmer
const TYPE_SETTLE = 0.35; // typed cells settle faster, so a line reads while the reader is still scrolling
const SNAP = 0.06; // a cell with a character of its own shows it once its level is this close to the target
const VISIBLE = 0.01; // below this level a cell draws nothing
const DOT = 0.025; // the empty field: the ramp's first glyph, the centred dot
const FRAME = 0.5; // the terminal's frame settles through mid-ramp glyphs into its own characters
const FRAME_FADES = 0.25; // share of the resolve after which the drawn frame dissolves, so two borders never stack
const BAND = 5; // rows on each side of the scanline that glow
const BAND_PEAK = 0.7; // the scanline's level at its centre: a bright seam of mid-ramp glyphs, not a solid bar
const BAND_GRAIN = 0.6; // share of the seam's level that varies per cell, so its rows never repeat one glyph
// The field's dots thin out toward the subject and fill in toward the stage's edges, dithered per cell: a halftone
// falloff, as the brand draws its dot fields, never a uniform screen.
const DOTS_NEAR = 0.1; // share of cells with a dot next to the fish and the terminal
const DOTS_FROM = 0.3; // the falloff starts this far out, in half the stage's width and height
const DOTS_TO = 1.3; // and ends here, past the middle of the stage's edges
const DOTS_FAR = 0.75; // share of cells with a dot at the edges: dithered to the last row, never a solid screen
const DOTS_EDGE = 8; // rows over which the dots thin out at the stage's top and bottom, so the field has no hard edge
const FLICKER = 0.002; // per step, the chance a typed glyph slips back into the ramp before resolving: the texture is still live
const FLICKER_DEPTH = 0.35; // how far it slips
const RIPPLE = 0.07; // the idle swing of the fish's levels, about one and a half ramp steps
const RIPPLE_SLOWS = 14; // a ripple crosses the fish in 14 slow durations, about four seconds
const RIPPLE_WAVE = 9; // rows per ripple wavelength, along the diagonal
const RIPPLE_IN = 4; // slow durations for the ripple to grow, so the canvas takes over from the poster without a jump
const SPRITE_GAP = 2; // device px between sprites, so a glyph's overhang never prints into its neighbour

// The session's timing, in keystrokes of scroll.
const PROMPT_PAUSE = 4; // a prompt waits this long before its first keystroke
const ENTER_PAUSE = 6; // a gap line, which has no real time, lands this long after its command
const MS_PER_KEY = 250; // real output lands at its data-ms from the real run, one keystroke per 250 ms of it
const BLOCK = '\u2588'; // stands for the cursor in the sprite sheets; the session holds no such glyph
const FRAME_GLYPHS = '+-|'; // the drawn terminal's corners, top and bottom, sides

const TAU = Math.PI * 2;
const clamp = (v) => Math.min(1, Math.max(0, v));
const span = ([a, b], p) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
// The classic shader hash: a fixed pseudo-random value per cell, so the dither is the same on every frame and load.
const hash = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const fontOf = (el) => { const s = getComputedStyle(el); return `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; };

// One sprite per glyph and ink, glyphs along x and inks along y, each in a box of the cell's device size. The face is
// proportional, so a glyph is centred in its box (the field's fixed cells) or starts at its left edge (the session's
// own character boxes, which are as wide as the widest of them). `blockW` is the width of the cursor block.
function sheet(glyphs, inks, font, w, h, ratio, baseline, center = true, blockW = w) {
  const cw = Math.ceil(w * ratio);
  const ch = Math.ceil(h * ratio);
  const canvas = Object.assign(document.createElement('canvas'), { width: (cw + SPRITE_GAP) * glyphs.length, height: (ch + SPRITE_GAP) * inks.length });
  const g = canvas.getContext('2d', { willReadFrequently: true }); // a CPU canvas: built once per layout, never waits on the GPU
  g.font = font;
  g.textAlign = center ? 'center' : 'left';
  inks.forEach((ink, row) => {
    g.fillStyle = ink;
    glyphs.forEach((glyph, col) => {
      g.setTransform(ratio, 0, 0, ratio, col * (cw + SPRITE_GAP), row * (ch + SPRITE_GAP));
      if (glyph === BLOCK) g.fillRect(0, 0, blockW, h);
      else g.fillText(glyph, center ? w / 2 : 0, baseline);
    });
  });
  return { canvas, cw, ch, index: new Map(glyphs.map((glyph, i) => [glyph, i])) };
}

function start(root) {
  const stage = root.querySelector('.hero__stage');
  const field = stage.querySelector('[data-field]');
  const type = stage.querySelector('[data-type]');
  const fctx = field.getContext('2d');
  const tctx = type.getContext('2d');
  const screen = root.querySelector('.term__screen');
  const caret = root.querySelector('[data-caret]');
  const ramp = [...stage.dataset.ramp];
  const slowMs = tokenMs(root, '--motion-duration-slow');
  const rippleMs = slowMs * RIPPLE_SLOWS;
  let grid = null;
  let text = null;
  let ratio = 1;
  let carry = 0;
  let lastP = -1;
  let resolve = -1;
  let loop = null;

  let elapsed = 0;
  const progress = () => clamp((elapsed - HOLD_MS) / STORY_MS);
  const glyphAt = (level) => ramp[Math.min(ramp.length - 1, Math.floor(level * ramp.length))];

  // The field: the posters' grid, extended over the whole canvas, with the fish and the terminal's frame on it.
  const layoutField = (box) => {
    const poster = [...stage.querySelectorAll('.hero__poster')].find((p) => p.offsetParent);
    const lines = [...poster.children];
    const longest = lines.reduce((a, b) => (b.textContent.length > a.textContent.length ? b : a));
    const cw = longest.getBoundingClientRect().width / longest.textContent.length;
    const ch = lines[0].getBoundingClientRect().height;
    const origin = lines[0].getBoundingClientRect();
    const font = fontOf(lines[0]);
    fctx.font = font;
    const m = fctx.measureText('M');
    const baseline = (ch - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    const [dx, dy] = [(origin.left - box.left) * ratio, (origin.top - box.top) * ratio];
    const [w, h] = [cw * ratio, ch * ratio];
    const [c0, r0] = [Math.ceil(dx / w), Math.ceil(dy / h)]; // whole cells left of and above the poster
    const g = { w, h, ox: dx - c0 * w, oy: dy - r0 * h, cellAspect: cw / ch };
    g.cols = Math.ceil((field.width - g.ox) / w);
    g.rows = Math.ceil((field.height - g.oy) / h);
    const n = g.cols * g.rows;
    g.fish = new Float32Array(n);
    lines.forEach((line, y) => [...line.textContent].forEach((glyph, x) => {
      const k = ramp.indexOf(glyph);
      if (k >= 0 && c0 + x < g.cols && r0 + y < g.rows) g.fish[(r0 + y) * g.cols + c0 + x] = (k + 0.5) / ramp.length;
    }));
    // The terminal's frame in field cells: +, - and | on the session's border box, and a clearing inside it.
    const t = screen.getBoundingClientRect();
    const col = (x) => Math.round(((x - box.left) * ratio - g.ox) / w);
    const row = (y) => Math.round(((y - box.top) * ratio - g.oy) / h);
    const [left, right, top, bottom] = [col(t.left), col(t.right) - 1, row(t.top), row(t.bottom) - 1];
    g.frame = new Int8Array(n).fill(-1); // -1: field; 0: inside the frame; otherwise 1 + the frame glyph's index in FRAME_GLYPHS
    for (let y = Math.max(0, top); y <= Math.min(g.rows - 1, bottom); y += 1) {
      for (let x = Math.max(0, left); x <= Math.min(g.cols - 1, right); x += 1) {
        const edgeX = x === left || x === right;
        const edgeY = y === top || y === bottom;
        g.frame[y * g.cols + x] = edgeX && edgeY ? 1 : edgeY ? 2 : edgeX ? 3 : 0;
      }
    }
    g.level = Float32Array.from(g.fish); // the field starts as the poster, and its dots settle in around it
    g.dot = new Float32Array(n);
    g.grain = new Float32Array(n);
    const [cx, cy] = [c0 + lines[0].textContent.length / 2, r0 + lines.length / 2]; // the subject's centre, in cells
    for (let i = 0; i < n; i += 1) {
      const [x, y] = [i % g.cols, Math.floor(i / g.cols)];
      const r = Math.hypot((x - cx) / (g.cols / 2), (y - cy) / (g.rows / 2));
      const edge = smooth(clamp(Math.min(y, g.rows - 1 - y) / DOTS_EDGE));
      const share = edge * (DOTS_NEAR + (DOTS_FAR - DOTS_NEAR) * smooth(clamp((r - DOTS_FROM) / (DOTS_TO - DOTS_FROM))));
      g.dot[i] = hash(i) < share ? DOT : 0;
      g.grain[i] = 1 - BAND_GRAIN * hash(i + n);
    }
    g.target = new Float32Array(n);
    g.ink = new Uint8Array(n);
    g.shown = new Int32Array(n).fill(-1);
    // Inks: 0 dot, 1 scanline, 2 the mark and the typed text, 3 the frame.
    const inks = ['--hero-ink-dot', '--hero-ink-scan', '--hero-ink-mark', '--hero-ink-frame'].map((name) => tokenColor(root, name));
    g.sheet = sheet([...ramp, ...FRAME_GLYPHS], inks, font, cw, ch, ratio, baseline);
    return g;
  };

  // The type: one item per character of the real session, at its own box, with the keystroke it appears on.
  const layoutType = (box) => {
    const items = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
    let unit = 0;
    let prompt = 0;
    let enter = 0;
    let paste = -1;
    let line = null;
    let size = null;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      const own = el.closest('.term__line');
      if (!own) continue; // the line breaks between lines
      if (own !== line) {
        if (line?.hasAttribute('data-cmd')) enter = unit;
        line = own;
        if (line.hasAttribute('data-cmd')) [prompt, unit] = [unit, unit + PROMPT_PAUSE];
        else unit = line.dataset.ms ? enter + line.dataset.ms / MS_PER_KEY : unit + ENTER_PAUSE;
      }
      for (let i = 0; i < node.length; i += 1) {
        let u = unit; // output: the whole line at once
        if (el.closest('.term__ps1')) u = prompt;
        else if (el.closest('[data-paste]')) u = paste >= 0 ? paste : (paste = unit += 1); // pasted in one keystroke
        // shortcut: the real run timed the dots line, not each dot, so its dots are spread evenly up to the line's end
        else if (el.hasAttribute('data-dots')) u = unit + ((i + 1) / node.length) * (enter + el.dataset.ms / MS_PER_KEY - unit);
        else if (line.hasAttribute('data-cmd')) u = unit += 1;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        size ||= { w: 0, h: r.height, font: fontOf(el) }; // a proportional session: each character has its own box
        size.w = Math.max(size.w, r.width); // the sprite box fits the widest
        items.push({ x: Math.round((r.left - box.left) * ratio), y: Math.round((r.top - box.top) * ratio), glyph: node.data[i], u, level: 0 });
      }
    }
    const c = caret.getBoundingClientRect();
    // Drawn, the session is all one ink, the fish's; its own colours arrive with the real text at the end.
    const inks = [tokenColor(root, '--hero-ink-mark'), getComputedStyle(caret, '::after').backgroundColor];
    const glyphs = [...new Set([...ramp, ...items.map((item) => item.glyph).filter((glyph) => glyph !== ' '), BLOCK])];
    tctx.font = size.font;
    return {
      items,
      total: unit,
      cursor: { x: Math.round((c.left - box.left) * ratio), y: Math.round((c.top - box.top) * ratio) },
      sheet: sheet(glyphs, inks, size.font, size.w, size.h, ratio, tctx.measureText('M').fontBoundingBoxAscent, false, parseFloat(getComputedStyle(caret, '::after').width) || size.w),
      drawn: '',
    };
  };

  const layout = () => {
    const again = !!grid;
    const box = field.getBoundingClientRect();
    type.width = field.width;
    type.height = field.height;
    ratio = field.width / Math.max(1, box.width);
    grid = layoutField(box);
    text = layoutType(box);
    lastP = -1;
    if (again) step(progress(), true); // after a resize, land on the current frame instead of replaying the settle
  };

  // Where each field cell is heading, and in which ink, at story position p.
  const aim = (p) => {
    const { cols, rows, fish, frame, dot, grain, target, ink } = grid;
    const scan = -BAND + span(WIPE, p) * (rows + BAND * 2); // the scanline's row; above it the terminal, below it the fish
    const frameGone = span(RESOLVE, p) > FRAME_FADES; // the real border is arriving: the drawn one leaves
    for (let y = 0; y < rows; y += 1) {
      const terminal = y + 0.5 < scan;
      const d = Math.abs(y + 0.5 - scan) / BAND;
      const glow = d < 1 ? BAND_PEAK * (1 - d) * (1 - d) : 0;
      for (let x = 0; x < cols; x += 1) {
        const i = y * cols + x;
        const f = frame[i];
        let level = dot[i];
        let tone = 0;
        if (terminal) {
          if (f === 0) level = 0;
          else if (f > 0) { level = frameGone ? 0 : FRAME; tone = 3; }
        } else if (fish[i] > 0) { level = fish[i]; tone = 2; }
        if (glow * grain[i] > level) { level = glow * grain[i]; tone = 1; }
        target[i] = level;
        ink[i] = tone;
      }
    }
  };

  const typed = (p) => (p < TYPE[0] ? -1 : span(TYPE, p) * text.total);

  // One step of the noisy settle. A snap lands every cell on its target at once: paused, or after a resize.
  const step = (p, snap) => {
    aim(p);
    const { level, target } = grid;
    for (let i = 0; i < level.length; i += 1) level[i] += (target[i] - level[i]) * (snap ? 1 : FIELD_SETTLE * Math.random());
    const keys = typed(p);
    const live = !snap && p < RESOLVE[0];
    for (const item of text.items) {
      const goal = item.u <= keys ? 1 : 0;
      item.level += (goal - item.level) * (snap ? 1 : TYPE_SETTLE * Math.random());
      if (live && goal && Math.random() < FLICKER) item.level = 1 - SNAP - FLICKER_DEPTH * Math.random();
    }
  };

  const drawField = (p, ms) => {
    const { cols, rows, w, h, ox, oy, level, target, ink, frame, shown, sheet: s, cellAspect } = grid;
    const swing = RIPPLE * (1 - smooth(clamp(p / RIPPLE_END))) * smooth(clamp(ms / (slowMs * RIPPLE_IN)));
    const phase = (TAU * ms) / rippleMs;
    const glyphs = ramp.length;
    for (let y = 0; y < rows; y += 1) {
      const y0 = Math.round(oy + y * h);
      for (let x = 0; x < cols; x += 1) {
        const i = y * cols + x;
        let v = level[i];
        if (swing && ink[i] === 2) v = Math.max(DOT, v + swing * Math.sin(phase - (TAU * (x * cellAspect + y)) / RIPPLE_WAVE));
        let code = -1;
        if (v >= VISIBLE) {
          const settled = ink[i] === 3 && Math.abs(v - target[i]) < SNAP; // the frame shows its own glyph once settled
          code = ink[i] * (glyphs + 3) + (settled ? glyphs + frame[i] - 1 : s.index.get(glyphAt(v)));
        }
        if (code === shown[i]) continue;
        shown[i] = code;
        const x0 = Math.round(ox + x * w);
        fctx.clearRect(x0, y0, Math.round(ox + (x + 1) * w) - x0, Math.round(oy + (y + 1) * h) - y0);
        if (code >= 0) fctx.drawImage(s.canvas, (code % (glyphs + 3)) * (s.cw + SPRITE_GAP), ink[i] * (s.ch + SPRITE_GAP), s.cw, s.ch, x0, y0, s.cw, s.ch);
      }
    }
    if (!('live' in stage.dataset)) stage.dataset.live = ''; // the canvas now holds the poster's picture
  };

  // The type layer is a few hundred sprites: it redraws whole, and only when a glyph or the cursor moved.
  const drawType = (p) => {
    const s = text.sheet;
    const keys = typed(p);
    const glyphs = [];
    let cursor = keys < 0 ? null : text.cursor;
    for (const item of text.items) {
      if (cursor === text.cursor && item.u > keys) cursor = item; // a terminal's cursor waits where the next character goes
      if (item.glyph === ' ' || item.level < VISIBLE) continue;
      glyphs.push(item.x, item.y, s.index.get(item.level > 1 - SNAP ? item.glyph : glyphAt(item.level)), 0);
    }
    if (cursor) glyphs.push(cursor.x, cursor.y, s.index.get(BLOCK), 1);
    const key = glyphs.join();
    if (key === text.drawn) return;
    text.drawn = key;
    tctx.clearRect(0, 0, type.width, type.height);
    for (let k = 0; k < glyphs.length; k += 4) {
      tctx.drawImage(s.canvas, glyphs[k + 2] * (s.cw + SPRITE_GAP), glyphs[k + 3] * (s.ch + SPRITE_GAP), s.cw, s.ch, glyphs[k], glyphs[k + 1], s.cw, s.ch);
    }
  };

  const render = (ms, delta) => {
    if (!grid) layout();
    elapsed = ms;
    const p = progress();
    let steps = 0;
    if (!loop.running) {
      step(p, true); // paused, or a redraw after a resize: land on the current frame, without the shimmer
      steps = 1;
    } else {
      carry = Math.min(carry + delta, STEP_MS * MAX_STEPS);
      for (; carry >= STEP_MS; carry -= STEP_MS, steps += 1) step(p, FIELD_SETTLE);
    }
    if (!steps && p === lastP) return;
    lastP = p;
    drawField(p, ms);
    drawType(p);
    const r = Math.round(span(RESOLVE, p) * 100) / 100;
    if (r !== resolve) root.style.setProperty('--resolve', String((resolve = r)));
  };

  const relayout = () => {
    // No story (reduced motion, or a phone, where the stage is not shown): there is no poster to measure.
    if (!grid || prefersReducedMotion()) return;
    layout();
    loop?.invalidate();
  };
  fitCanvas(field, relayout);
  loop = createLoop({ root, toggle: root.querySelector('[data-motion-toggle]'), frame: render });
  loop.invalidate(); // a visitor who paused on an earlier visit still gets the glyph field, standing still
}

function initHero(root) {
  const canvases = root.querySelectorAll('.hero__glyphs');
  // The page's first 2D draw sets up the canvas pipeline. Now, before first paint, it costs a few milliseconds; later,
  // a software GPU busy with the first frames made the same draw block the main thread.
  canvases.forEach((canvas) => canvas.getContext('2d').clearRect(0, 0, 1, 1));
  const poster = root.querySelector('.hero__poster span');
  afterFirstPaint()
    .then(() => document.fonts.load(fontOf(poster)).catch(() => [])) // without the face the canvas copies the fallback's metrics
    .then(() => start(root));
}

const hero = document.querySelector('[data-hero]');
if (hero) initHero(hero);
})();
