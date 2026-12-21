/* Page guard, loaded first and synchronously on every page.
   1. Clickjacking: GitHub Pages can't send X-Frame-Options or a frame-ancestors CSP header (and a <meta>
      CSP can't carry frame-ancestors), so the page refuses to render inside a frame.
   2. Trusted Types: the CSP requires them and allows one policy, 'wr4ktz', made here. Every HTML string
      and script URL the site uses goes through window.wrSafe, which checks it first. Browsers without
      Trusted Types get the same checks. */
(function () {
  'use strict';
  var framed;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) {
    document.documentElement.style.setProperty('display', 'none', 'important');
    try { window.top.location.replace(window.location.href); } catch (e) { /* sandboxed or blocked: stay hidden */ }
  }
  try { if (window.opener) window.opener = null; } catch (e) { /* nothing to cut */ }

  // HTML strings only ever come from the site's own templates (text in them is escaped, so any "<" is a
  // real tag). Refuse markup that could run code or change where the page loads from.
  var BAD_TAG = /<\s*\/?\s*(script|iframe|frame|frameset|object|embed|base|meta|link|form|style|template|noscript)\b/i;
  var BAD_ATTR = /<[^>]*[\s"'\/]on[a-z]+\s*=/i;
  var BAD_URL = /<[^>]*=\s*["']?\s*(javascript|vbscript|data\s*:\s*text\/html)/i;
  // The only script the site loads at runtime: a gallery piece, art/<slug>.js, same origin.
  var SCRIPT_URL = /^art\/[a-z0-9][a-z0-9-]{0,63}\.js$/;

  function checkHTML(s) {
    s = String(s);
    if (BAD_TAG.test(s) || BAD_ATTR.test(s) || BAD_URL.test(s)) throw new TypeError('wrSafe: blocked HTML');
    return s;
  }
  function checkScriptURL(u) {
    u = String(u);
    if (!SCRIPT_URL.test(u)) throw new TypeError('wrSafe: blocked script URL ' + u.slice(0, 80));
    return u;
  }

  var policy = null;
  if (window.trustedTypes && typeof window.trustedTypes.createPolicy === 'function') {
    try { policy = window.trustedTypes.createPolicy('wr4ktz', { createHTML: checkHTML, createScriptURL: checkScriptURL }); }
    catch (e) { policy = null; }
  }

  var wrSafe = Object.freeze({
    /* el.innerHTML = s, checked */
    html: function (el, s) { el.innerHTML = policy ? policy.createHTML(s) : checkHTML(s); },
    /* value for script.src, checked */
    scriptURL: function (u) { return policy ? policy.createScriptURL(u) : checkScriptURL(u); },
    /* slug from a URL, storage or the manifest: a-z, 0-9 and dashes only */
    slug: function (s) { return typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(s); }
  });
  try { Object.defineProperty(window, 'wrSafe', { value: wrSafe, writable: false, configurable: false, enumerable: false }); }
  catch (e) { /* already defined: keep the first */ }
})();
