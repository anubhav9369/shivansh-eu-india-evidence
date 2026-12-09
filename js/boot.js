/* Runs before first paint (blocking, tiny). Decides whether the drawing intro plays.
   The intro plays once per browser session, never for reduced motion and never on a deep link. */
(function () {
  var r = document.documentElement;
  r.classList.add('js');
  try {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var seen = sessionStorage.getItem('ss-intro');
    if (!reduce && !seen && !location.hash) r.classList.add('intro');
  } catch (e) { /* storage blocked: skip the intro */ }
  // fail-safe: if the intro script never runs, the page must still appear
  setTimeout(function () { if (!window.__introRunning) { r.classList.remove('intro', 'locked'); } }, 2500);
})();
