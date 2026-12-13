/* Controller support — makes the gallery navigable with a gamepad (Xbox browser & co).
   D-pad / left stick move focus spatially, A activates, B goes back/closes, bumpers & right
   stick scroll. Adds `.gamepad` to <html> once a pad is seen so the CSS can show a TV-safe,
   high-contrast focus ring. Pure enhancement: with no pad connected it does nothing. */
(function () {
  'use strict';
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const html = document.documentElement;
  let active = false;
  function setActive(on) { if (on !== active) { active = on; html.classList.toggle('gamepad', on); } }

  function focusables() {
    const dlg = document.querySelector('dialog[open]');
    const scope = dlg || document;
    return [...scope.querySelectorAll(FOCUSABLE)].filter((el) => {
      if (el.disabled || el.closest('[hidden]')) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
      return true;
    });
  }
  const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  function moveFocus(dir) {
    const els = focusables(); if (!els.length) return;
    const cur = els.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) return focusEl(els[0]);
    const c = mid(cur.getBoundingClientRect());
    let best = null, cost = Infinity;
    for (const el of els) {
      if (el === cur) continue;
      const m = mid(el.getBoundingClientRect());
      const dx = m.x - c.x, dy = m.y - c.y;
      let fwd, perp;
      if (dir === 'right') { fwd = dx; perp = Math.abs(dy); }
      else if (dir === 'left') { fwd = -dx; perp = Math.abs(dy); }
      else if (dir === 'down') { fwd = dy; perp = Math.abs(dx); }
      else { fwd = -dy; perp = Math.abs(dx); }
      if (fwd <= 2) continue;                       // must lie in the pressed direction
      const k = fwd + perp * 2;                     // nearest ahead, penalise sideways drift
      if (k < cost) { cost = k; best = el; }
    }
    if (best) focusEl(best);
  }
  function focusEl(el) { try { el.focus({ preventScroll: true }); } catch { el.focus(); } el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); }
  function activate(el) { if (el && el !== document.body) el.click(); }
  function back() {
    const dlg = document.querySelector('dialog[open]');
    if (dlg) { dlg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); if (dlg.open) dlg.close(); return; }
    const openMenu = document.querySelector('.dd-menu:not([hidden]),.dl-menu:not([hidden])');
    if (openMenu) document.body.click();
  }

  const DEAD = 0.55, REPEAT = 170;
  let lastDir = 0;
  const was = {};
  const edge = (gp, i) => { const b = gp.buttons[i]; const now = !!(b && (b.pressed || b.value > 0.5)); const e = now && !was[i]; was[i] = now; return e; };

  function poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp) {
      setActive(true);
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const B = (i) => gp.buttons[i] && gp.buttons[i].pressed;
      const up = B(12) || ay < -DEAD, down = B(13) || ay > DEAD, left = B(14) || ax < -DEAD, right = B(15) || ax > DEAD;
      const now = performance.now();
      if (up || down || left || right) { if (now - lastDir > REPEAT) { lastDir = now; moveFocus(up ? 'up' : down ? 'down' : left ? 'left' : 'right'); } }
      else lastDir = 0;
      if (edge(gp, 0)) activate(document.activeElement);   // A
      if (edge(gp, 1)) back();                              // B
      const ry = gp.axes[3] || 0;                           // right stick → scroll
      if (Math.abs(ry) > DEAD) scrollBy(0, ry * 26);
      if (B(4)) scrollBy(0, -20);                           // LB
      if (B(5)) scrollBy(0, 20);                            // RB
    }
    requestAnimationFrame(poll);
  }
  addEventListener('gamepadconnected', () => setActive(true));
  if (navigator.getGamepads) requestAnimationFrame(poll);
})();
