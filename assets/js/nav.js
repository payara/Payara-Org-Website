// Everything on this site that needs a little JavaScript. Independent
// blocks; nothing on any page depends on any of them having run.

// ---------------------------------------------------------------------------
// Mobile navigation. The nav is a plain list that CSS turns into a panel below
// 64rem when scripting is on; this flips the disclosure state so assistive tech
// and CSS agree, and closes it on Escape.
// ---------------------------------------------------------------------------
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.setAttribute('data-open', String(open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  }

  toggle.addEventListener('click', function () {
    setOpen(nav.getAttribute('data-open') !== 'true');
  });

  // A tap or a click outside the open panel closes it: a phone has no Escape key.
  document.addEventListener('click', function (e) {
    if (nav.getAttribute('data-open') !== 'true' || nav.contains(e.target) || toggle.contains(e.target)) return;
    setOpen(false);
  });

  // Escape closes the panel and hands focus back to the button that opened it.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || nav.getAttribute('data-open') !== 'true') return;
    setOpen(false);
    toggle.focus();
  });

  // Collapse again when the viewport grows past the breakpoint.
  window.matchMedia('(min-width: 64rem)').addEventListener('change', function (e) {
    if (e.matches) setOpen(false);
  });
})();

// ---------------------------------------------------------------------------
// External links open in a new tab. The markdown render hook does this for
// prose and layouts/_partials/link-attrs.html does it for template-authored
// anchors; this is the safety net for anything added later that forgets both.
// ---------------------------------------------------------------------------
(function () {
  var here = window.location.host;
  var links = document.querySelectorAll('a[href^="http"], a[href^="//"]');
  Array.prototype.forEach.call(links, function (a) {
    if (a.host === here || a.hasAttribute('target')) return;
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', a.rel ? a.rel + ' noopener' : 'noopener');
  });
})();

// ---------------------------------------------------------------------------
// Copy a code block. Every .code-block gets a copy of the button in
// <template id="copy-code"> (copy-button.html). The text is the block's code,
// copied with the browser's Clipboard API (secure pages only, so no button
// where it is missing).
// ---------------------------------------------------------------------------
(function () {
  var template = document.getElementById('copy-code');
  if (!template || !navigator.clipboard) return;

  document.querySelectorAll('.code-block').forEach(function (block) {
    // With line numbers in a table Hugo writes two <pre>: the numbers, then the code.
    var pres = block.querySelectorAll('pre');
    var pre = pres[pres.length - 1];
    if (!pre) return;

    var button = template.content.firstElementChild.cloneNode(true);
    var label = button.querySelector('[data-label]');
    var idle = label.textContent;
    var timer = 0;

    button.addEventListener('click', function () {
      navigator.clipboard.writeText(pre.textContent.replace(/\n$/, '')).then(function () {
        button.setAttribute('data-copied', '');
        label.textContent = label.getAttribute('data-done');
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.removeAttribute('data-copied');
          label.textContent = idle;
        }, 2000);
      });
    });
    block.appendChild(button);
  });
})();
