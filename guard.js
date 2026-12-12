/* Clickjacking guard. GitHub Pages can't send X-Frame-Options or a frame-ancestors CSP header
   (and a <meta> CSP can't carry frame-ancestors), so the page refuses to render inside a frame. */
(function () {
  'use strict';
  var framed;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (!framed) return;
  document.documentElement.style.setProperty('display', 'none', 'important');
  try { window.top.location.replace(window.location.href); } catch (e) { /* sandboxed or blocked: stay hidden */ }
})();
