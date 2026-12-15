/* wr4ktz intro — an ASCII tunnel you fly down, ending in a light that dissolves into the site.
   Canvas2D only (no extra WebGL contexts). Runs once per session; skippable (button / Esc / tap);
   off for prefers-reduced-motion. Replay for testing with ?intro=force                         */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'wr4ktz_intro_v1';
  const params = new URLSearchParams(location.search);
  const force = params.get('intro') === 'force' || params.get('intro') === '1';
  if (!force) {
    if (reduced) return;
    try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  }
  try { sessionStorage.setItem(KEY, '1'); } catch (e) {}

  const FLY = 2.5;          // seconds flying down the tunnel
  const FADE = 1.0;         // seconds the tunnel opens up and dissolves into the page
  const TOTAL = FLY + FADE;

  /* ---------- overlay DOM ---------- */
  const root = document.createElement('div');
  root.className = 'intro';
  root.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas');
  cv.className = 'intro-cv';
  const skip = document.createElement('button');
  skip.className = 'intro-skip';
  skip.type = 'button';
  skip.textContent = 'skip ▸';
  root.appendChild(cv);
  root.appendChild(skip);
  (document.body || document.documentElement).appendChild(root);
  document.documentElement.classList.add('intro-lock');

  const ctx = cv.getContext('2d', { alpha: false });

  let W = 0, H = 0, dpr = 1, cell = 10, cols = 0, rows = 0, ox = 0, oy = 0;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cell = Math.max(8, Math.min(15, Math.round(W / 90)));
    cols = Math.floor(W / cell); rows = Math.floor(H / cell);
    ox = Math.floor((W - cols * cell) / 2); oy = Math.floor((H - rows * cell) / 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = Math.round(cell * 1.1) + 'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  }
  size();

  /* ---------- palette: 16 brightness steps each, baked so there's no per-cell alpha ---------- */
  const STEPS = 16;
  const ramp = (r, g, b) => Array.from({ length: STEPS }, (_, i) => {
    const k = Math.pow(i / (STEPS - 1), 0.9);
    return `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`;
  });
  const GREEN = ramp(111, 227, 168);     // site accent
  const AMBER = ramp(242, 205, 107);     // every 4th ring
  const WHITE = ramp(244, 255, 250);     // the light at the end
  const DENS = ' .:-=+*#%@';

  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  function render(el) {
    const fly = el / FLY;                              // 0..1 over the flight, >1 during the fade
    // forward travel eases from a drift into a rush
    const T = el * 1.15 + Math.pow(clamp(fly), 3) * 7.5 + Math.max(0, el - FLY) * 14;
    const swayX = Math.sin(el * 1.7) * cols * 0.05 * (1 - clamp(fly) * 0.6);
    const swayY = Math.cos(el * 1.3) * rows * 0.04 * (1 - clamp(fly) * 0.6);
    const cx = cols / 2 + swayX, cy = rows / 2 + swayY;
    const inv = 2 / rows;                              // normalise so r=1 is the half-height
    const rollA = el * 0.35;                           // slow roll of the whole tunnel
    const lightP = smooth((el - FLY * 0.55) / (FLY * 0.45 + FADE * 0.7));
    const lightR = lightP * lightP * 1.9;              // radius of the glow at the end, in half-heights
    const intro = smooth(el / 0.45);                   // fade in from black

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    for (let r = 0; r < rows; r++) {
      const dy = (r + 0.5 - cy);
      for (let c = 0; c < cols; c++) {
        const dx = (c + 0.5 - cx);
        const rad = Math.hypot(dx, dy) * inv;
        const ang = Math.atan2(dy, dx) + rollA;

        let lvl, pal = GREEN, ch;
        const glow = lightR > 0 ? lightR - rad : -1;
        if (glow > 0) {                                // inside the light: white-hot, soft edge
          lvl = clamp(0.55 + glow * 1.4);
          pal = WHITE;
          ch = DENS[Math.min(9, (4 + lvl * 5) | 0)];
        } else {
          const z = 1.5 / (rad + 0.06) + T;           // depth coordinate
          const ring = z - Math.floor(z);
          const u = ang / (Math.PI * 2) * 20;          // 20 ribs
          const spk = u - Math.floor(u);
          const zi = Math.floor(z);
          const onRing = ring < 0.13;
          const onRib = spk < 0.085 || spk > 0.915;
          let v;
          if (onRing) { v = 0.95 - ring * 3; ch = (zi & 3) === 0 ? '#' : '='; if ((zi & 3) === 0) pal = AMBER; }
          else if (onRib) {
            v = 0.62;
            const q = ((ang % Math.PI) + Math.PI) % Math.PI / Math.PI;     // 0..1 around a half turn
            ch = q < 0.125 || q > 0.875 ? '-' : q < 0.375 ? '\\' : q < 0.625 ? '|' : '/';
          } else {
            const h = hash(Math.floor(u * 3) + Math.floor(z * 4) * 7.13, Math.floor(u * 3) * 1.7 + 0.5);
            if (h > 0.5) continue;                    // speckled wall texture
            v = 0.35 + h * 0.6; ch = h > 0.34 ? '.' : h > 0.16 ? ':' : '+';
          }
          // fog: dark far away (centre), bright at the walls rushing past
          v *= Math.pow(clamp(rad * 1.3), 0.85) * 1.3 * (1 - lightP * 0.35);
          // brighten toward the light as it opens up
          if (lightR > 0) v += clamp(1 - (rad - lightR) * 2.2) * 0.5 * lightP;
          lvl = clamp(v);
        }
        lvl *= intro;
        const k = (lvl * (STEPS - 1)) | 0;
        if (k < 1) continue;
        ctx.fillStyle = pal[k];
        ctx.fillText(ch, ox + c * cell + cell * 0.5, oy + r * cell + cell * 0.5);
      }
    }
  }

  /* ---------- finish: the tunnel opens from the centre and the page shows through ---------- */
  let start = 0, raf = 0, done = false, fading = false;
  function release() {                                  // hand the page back (hero reveal starts here)
    if (fading) return; fading = true;
    document.documentElement.classList.remove('intro-lock');
    root.style.pointerEvents = 'none';
    skip.style.display = 'none';
  }
  function end() {
    if (done) return; done = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    release();
    root.remove();
  }
  function cutShort() {                                 // skip: short dissolve from wherever we are
    if (done || cutting) return; cutting = true;
    release();
    const from = performance.now(), o0 = parseFloat(root.style.opacity || '1');
    const step = (n) => {
      const p = clamp((n - from) / 260);
      root.style.opacity = String(o0 * (1 - p));
      if (p < 1) requestAnimationFrame(step); else end();
    };
    cancelAnimationFrame(raf); requestAnimationFrame(step);
  }
  let cutting = false;

  function dissolve(el) {
    const p = clamp((el - FLY) / FADE);
    release();
    const R = Math.hypot(W, H) * 0.62 * smooth(p) + 1;  // hole in the overlay grows from the light
    const soft = 40 + R * 0.35;
    const m = `radial-gradient(circle at 50% 50%, transparent ${R}px, #000 ${R + soft}px)`;
    root.style.webkitMaskImage = m; root.style.maskImage = m;
    root.style.opacity = String(1 - smooth((p - 0.35) / 0.65));
  }

  function frame(now) {
    if (done || cutting) return;
    if (!start) start = now;
    const el = (now - start) / 1000;
    if (el >= TOTAL) { end(); return; }
    try { render(el); if (el > FLY) dissolve(el); } catch (e) { window.__introErr = (e && e.stack) || String(e); end(); return; }
    raf = requestAnimationFrame(frame);
  }

  let rz = 0;
  function onResize() { clearTimeout(rz); rz = setTimeout(size, 120); }
  function onKey(e) { if (e.key === 'Escape') cutShort(); }
  skip.addEventListener('click', cutShort);
  window.addEventListener('resize', onResize);
  document.addEventListener('keydown', onKey);
  if (force) {
    window.__introRenderAt = (el) => { try { render(el); if (el > FLY) dissolve(el); return 'ok'; } catch (e) { return (e && e.stack) || String(e); } };
    window.__introStop = () => { done = true; cancelAnimationFrame(raf); };   // test hook: freeze loop, keep overlay
  }
  raf = requestAnimationFrame(frame);
})();
