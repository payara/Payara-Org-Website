// The theme switch. Loaded in <head> by layouts/_partials/theme.html, and not deferred: the mode is applied before
// first paint, by turning on the dark stylesheet that sits in <head>, switched off. Then the button in the header is
// wired up. The mode is the one the visitor picked with the button, and until they pick one, the one their system asks
// for (prefers-color-scheme). With no script the page is in the light theme.
(function () {
  var KEY = 'payara-theme';
  var MODES = ['light', 'dark'];
  var root = document.documentElement;

  var system = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  // the choice made with the button, or null when none was made
  function picked() {
    try { var v = localStorage.getItem(KEY); return MODES.indexOf(v) < 0 ? null : v; } catch (e) { return null; }
  }
  // the mode of the page: the choice, else what the system asks for
  function stored() {
    return picked() || (system && system.matches ? 'dark' : 'light');
  }

  // the dark stylesheet in <head> is on in dark mode and off in light
  function sheets(mode) {
    var links = document.querySelectorAll('link[data-theme-sheet]');
    for (var i = 0; i < links.length; i++) {
      links[i].media = links[i].getAttribute('data-theme-sheet') === mode ? 'all' : 'not all';
    }
  }

  // data-theme on <html> is the mode: the stylesheet reads it for the white logos and for the icon of the button
  function apply(mode) {
    root.setAttribute('data-theme', mode);
    sheets(mode);
  }

  apply(stored());

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.querySelector('[data-theme-toggle]');
    if (!button) return;

    // The button says what a press does, and the stylesheet shows the icon of that mode.
    function sync() {
      var dark = root.getAttribute('data-theme') === 'dark';
      button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }

    sync();
    button.addEventListener('click', function () {
      var mode = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, mode); } catch (e) { /* private mode: the choice lasts until reload */ }
      apply(mode);
      sync();
    });
    // Another tab, and a page that comes back from the back-forward cache, show the choice made since.
    window.addEventListener('pageshow', function () { apply(stored()); sync(); });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { apply(stored()); sync(); } });
    // The system changes its mode, at sunset for one: a visitor who picked nothing follows it.
    if (system && system.addEventListener) system.addEventListener('change', function () { apply(stored()); sync(); });
  });
})();
