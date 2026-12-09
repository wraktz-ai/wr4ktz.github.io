/* wr4ktz intro — breakcore ASCII cold-open.
   Canvas2D only (no extra WebGL contexts). Hard-cuts through scenes, then reveals
   the site. Runs once per session; skippable; off for prefers-reduced-motion.
   Replay for testing with ?intro=force                                           */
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

  /* ---------- 5x7 block font (big words, digits) ---------- */
  const FD = {
    A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
    C: '.####|#....|#....|#....|#....|#....|.####',
    D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
    E: '#####|#....|#....|####.|#....|#....|#####',
    I: '#####|..#..|..#..|..#..|..#..|..#..|#####',
    K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
    L: '#....|#....|#....|#....|#....|#....|#####',
    M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
    N: '#...#|##..#|#.#.#|#.#.#|#..##|#...#|#...#',
    O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
    P: '####.|#...#|#...#|####.|#....|#....|#....',
    R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
    T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
    W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
    Z: '#####|....#|...#.|..#..|.#...|#....|#####',
    0: '.###.|#..##|#.#.#|#.#.#|#.#.#|##..#|.###.',
    1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
    2: '.###.|#...#|....#|...#.|..#..|.#...|#####',
    3: '####.|....#|....#|.###.|....#|....#|####.',
    7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
    ':': '.....|..#..|.....|.....|..#..|.....|.....',
    ' ': '.....|.....|.....|.....|.....|.....|.....',
  };
  for (const k in FD) FD[k] = FD[k].split('|');

  /* ---------- overlay DOM ---------- */
  const root = document.createElement('div');
  root.className = 'intro';
  root.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas');
  cv.className = 'intro-cv';
  const bar = document.createElement('div');
  bar.className = 'intro-bar';
  const barf = document.createElement('i');
  bar.appendChild(barf);
  const skip = document.createElement('button');
  skip.className = 'intro-skip';
  skip.type = 'button';
  skip.textContent = 'skip ▸';
  root.appendChild(cv);
  root.appendChild(bar);
  root.appendChild(skip);
  (document.body || document.documentElement).appendChild(root);
  document.documentElement.classList.add('intro-lock');

  const ctx = cv.getContext('2d', { alpha: false });
  const fld = document.createElement('canvas');
  const fc = fld.getContext('2d');
  const tmp = document.createElement('canvas');
  const tc = tmp.getContext('2d');

  let W = 0, H = 0, dpr = 1, cell = 10, cols = 0, rows = 0, ox = 0, oy = 0, FONT = '';
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    for (const c of [cv, fld, tmp]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cell = Math.max(7, Math.min(16, Math.round(W / 92)));
    cols = Math.floor(W / cell); rows = Math.floor(H / cell);
    ox = Math.floor((W - cols * cell) / 2); oy = Math.floor((H - rows * cell) / 2);
    FONT = Math.round(cell * 1.08) + 'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
    fc.setTransform(dpr, 0, 0, dpr, 0, 0);
    fc.textBaseline = 'middle'; fc.textAlign = 'center'; fc.font = FONT;
  }
  size();

  /* current render target (the field) */
  let g = fc;
  function put(c, r, ch, col, a) {
    if (c < 0 || r < 0 || c >= cols || r >= rows || ch === ' ' || ch == null) return;
    g.globalAlpha = a == null ? 1 : a;
    g.fillStyle = col;
    g.fillText(ch, ox + c * cell + cell * 0.5, oy + r * cell + cell * 0.5);
  }
  function text(str, c, r, col, a) { for (let i = 0; i < str.length; i++) put(c + i, r, str[i], col, a); }
  function block(word, sc, cx, cy, col, reveal, jit) {
    // reveal: optional fn(idx)->0..1 gate; jit: cell jitter amount
    const glyphW = 6 * sc, totalW = word.length * glyphW - sc;
    let bx = cx - (totalW >> 1);
    for (let li = 0; li < word.length; li++) {
      const gl = FD[word[li]] || FD[' '];
      const jx = jit ? ((Math.random() * 2 - 1) * jit) | 0 : 0;
      const jy = jit ? ((Math.random() * 2 - 1) * jit) | 0 : 0;
      for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) {
        if (gl[gy][gx] !== '#') continue;
        if (reveal && Math.random() > reveal(li)) {
          // not yet locked: scatter a stray glyph
          put(bx + gx * sc + jx, cy - 3 * sc + gy * sc + jy, '▒', col, 0.35);
          continue;
        }
        for (let i = 0; i < sc; i++) for (let j = 0; j < sc; j++)
          put(bx + gx * sc + i + jx, cy - 3 * sc + gy * sc + j + jy, '█', col);
      }
      bx += glyphW;
    }
  }

  /* ---------- glitch / composite helpers ---------- */
  function ghost(color, dx) {
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.globalCompositeOperation = 'source-over';
    tc.clearRect(0, 0, tmp.width, tmp.height);
    tc.drawImage(fld, 0, 0);
    tc.globalCompositeOperation = 'source-in';
    tc.fillStyle = color;
    tc.fillRect(0, 0, tmp.width, tmp.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(tmp, Math.round(dx * dpr), 0);
  }
  function tear(amount) {
    const n = (Math.random() * amount * 11) | 0;
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < n; i++) {
      const sy = Math.random() * cv.height;
      const h = (3 + Math.random() * 26) * dpr;
      const dx = (Math.random() * 2 - 1) * amount * 55 * dpr;
      ctx.drawImage(cv, 0, sy, cv.width, h, dx, sy, cv.width, h);
    }
  }
  function noise(a) {
    if (a <= 0) return;
    const n = (a * (cv.width / dpr) * 0.22) | 0;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = Math.random() * cv.width, y = Math.random() * cv.height, s = dpr * (1 + Math.random() * 2);
      ctx.globalAlpha = Math.random() * 0.5;
      ctx.fillStyle = Math.random() < 0.22 ? '#ff3030' : '#d7f2e6';
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- scenes (draw into field via put) ---------- */
  const GL = '░▒▓█/\\|=<>#@%&$*+:.';
  const rc = (s) => s[(Math.random() * s.length) | 0];
  const CX = () => cols / 2, CY = () => rows / 2;

  function boot(t) {
    const lines = ['WR4KTZ // ASCII SIGNAL', '> acquiring carrier .....', '> decode stream ... [ok]', '> warming render cores █▓▒░'];
    const total = Math.floor(t * 150);
    let seen = 0, r0 = ((rows / 2) | 0) - 3, c0 = Math.max(2, (cols / 2 | 0) - 14);
    for (let li = 0; li < lines.length; li++) {
      const L = lines[li];
      for (let i = 0; i < L.length; i++) {
        if (seen++ > total) { drawCursor(c0 + i, r0 + li * 2); return; }
        put(c0 + i, r0 + li * 2, L[i], li === 0 ? '#f2cd6b' : '#6fe3a8');
      }
    }
    // edge hex flicker
    for (let k = 0; k < 10; k++) put((Math.random() * cols) | 0, (Math.random() * rows) | 0, rc('0123456789ABCDEF'), '#2f6f52', 0.6);
    function drawCursor(c, r) { if ((performance.now() / 160 | 0) % 2) put(c, r, '█', '#6fe3a8'); }
  }

  function eye(t, p) {
    const cx = CX(), cy = CY();
    const open = Math.min(1, p / 0.42);
    const blink = p > 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.07) : 1; // quick blink near end
    const ap = open * blink;
    const rx = cols * 0.40, ry = rows * 0.42;
    const look = Math.sin(t * 2.4) * 0.12;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const nx = (c - cx) / rx, ny = (r - cy) / ry;
      const lid = Math.sqrt(Math.max(0, 1 - nx * nx)); // almond half-height at this x
      if (Math.abs(ny) > lid * ap) continue;
      const dx = nx - look, dy = ny * 1.55;
      const rr = Math.sqrt(dx * dx + dy * dy);
      if (rr < 0.10) { put(c, r, '█', '#120a04'); continue; }      // pupil
      if (rr < 0.17) { put(c, r, '@', '#1a0f06'); continue; }
      if (rr < 0.40) {                                                   // iris
        const b = 1 - (rr - 0.17) / 0.24;
        const ch = '@%#*+=:.'[(Math.min(7, (b * 7) | 0))];
        const warm = b > 0.55 ? '#ffd56b' : b > 0.3 ? '#e39a3c' : '#9c5a22';
        put(c, r, Math.random() < 0.85 ? ch : '·', warm);
        continue;
      }
      // sclera / lid edge
      const edge = Math.abs(Math.abs(ny) - lid * ap) < 0.08;
      put(c, r, edge ? '─' : (Math.random() < 0.5 ? '·' : ' '), edge ? '#8d5a2a' : '#3c3630', edge ? 1 : 0.5);
    }
  }

  function curtain(t) {
    const band = cols * 0.82;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (c > band) { if (Math.random() < 0.9) put(c, r, '█', '#e0202a', 0.5 + Math.random() * 0.5); continue; }
      const d = Math.random();
      if (d < 0.62) put(c, r, rc(GL), d < 0.08 ? '#ff2a2a' : (d < 0.3 ? '#9fb0a8' : '#eef4f0'), 0.5 + Math.random() * 0.5);
    }
  }

  function wordScene(w, t, color) {
    const sc = Math.max(1, Math.min(4, Math.floor(cols * 0.86 / (w.length * 6))));
    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(t * 26));
    // faint crosshair
    for (let c = 0; c < cols; c++) put(c, CY() | 0, '─', '#3a0e0e', 0.5);
    block(w, sc, CX() | 0, CY() | 0, color, null, 1);
    // overlay flash by redrawing brighter sometimes handled via alpha
    void pulse;
  }

  // molecule (dopamine-ish skeleton): [x,y,z, isOxygen?]
  const ATOMS = [
    [-2.2, -0.9, 0, 0], [-1.1, -1.5, 0.4, 0], [0.0, -0.9, 0, 0], [0.0, 0.4, -0.3, 0],
    [-1.1, 1.0, 0.1, 0], [-2.2, 0.4, 0.2, 0], [-3.3, -1.5, 0.3, 1], [-3.3, 1.0, -0.4, 1],
    [1.1, 1.0, 0.2, 0], [2.2, 0.4, -0.1, 0], [3.2, 1.0, 0.3, 2],
  ];
  const BONDS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [5, 7], [3, 8], [8, 9], [9, 10]];
  function molecule(t) {
    const cx = CX(), cy = CY(), a = t * 1.5;
    const sx = cols * 0.145, sy = rows * 0.145, ca = Math.cos(a), sa = Math.sin(a);
    const P = ATOMS.map(([x, y, z]) => {
      const X = x * ca - z * sa, Z = x * sa + z * ca;
      return [cx + X * sx, cy + y * sy, Z];
    });
    for (const [i, j] of BONDS) {
      const [ax, ay] = P[i], [bx, by] = P[j], steps = Math.max(2, (Math.hypot(bx - ax, by - ay)) | 0);
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        put((ax + (bx - ax) * u) | 0, (ay + (by - ay) * u) | 0, '·', '#7fa6c8', 0.8);
      }
    }
    ATOMS.forEach((at, i) => {
      const [x, y, z] = P[i], bright = 0.6 + (z + 1.5) / 3 * 0.4;
      const col = at[3] === 1 ? '#ff3a3a' : at[3] === 2 ? '#4fd0ff' : '#f2f6f4';
      put(x | 0, y | 0, '█', col, bright);
      put((x | 0) + 1, y | 0, '█', col, bright * 0.7);
    });
    text('MOL // DOPAMINE  C8H11NO2', 2, 1, '#4f6b60', 0.8);
  }

  function spiral(t) {
    const cx = CX(), cy = CY(), asp = cols / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const nx = (c - cx) / cols * 2 * asp, ny = (r - cy) / rows * 2;
      const rr = Math.hypot(nx, ny), ang = Math.atan2(ny, nx);
      const v = Math.sin(ang * 5 + 2.4 / (rr + 0.08) - t * 7 + t);
      if (v > 0.35) {
        const b = Math.max(0, 1 - rr);
        put(c, r, '@%#*+=:.'[(Math.min(7, ((v) * 7) | 0))], rr < 0.18 ? '#eafff6' : (b > 0.4 ? '#58e0c8' : '#2a8f9e'), 0.5 + b * 0.5);
      }
    }
    put(cx | 0, cy | 0, '█', '#ffffff');
  }

  function countdown(t, p) {
    const settle = p > 0.5;
    let s = '03:07';
    if (!settle) { const d = () => ((Math.random() * 10) | 0); s = d() + '' + d() + ':' + d() + d(); }
    const w = s.replace(':', ':');
    const sc = Math.max(1, Math.min(4, Math.floor(cols * 0.8 / (5 * 6))));
    block(w, sc, CX() | 0, CY() | 0, '#f3f7f4', null, settle ? 0 : 2);
    text('// T-MINUS LOCK', (CX() - 7) | 0, (CY() + sc * 5) | 0, '#51d08a', 0.9);
  }

  function crosshair(t, p) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      if (((c + r) % 7) < 2) put(c, r, '/', '#3a0d0d', 0.8);
    const tx = (CX() + Math.sin(t * 6) * cols * 0.22) | 0, ty = (CY() + Math.cos(t * 5) * rows * 0.14) | 0;
    for (let c = 0; c < cols; c++) put(c, ty, '─', '#ff2a2a', 0.5);
    for (let r = 0; r < rows; r++) put(tx, r, '│', '#ff2a2a', 0.5);
    put(tx, ty, '┼', '#ffffff');
    text('[ LOCK ]', tx + 2, ty - 1, '#ff5555');
  }

  function title(t, p) {
    const sc = Math.max(1, Math.min(5, Math.floor(cols * 0.78 / (6 * 6))));
    const rev = (li) => Math.min(1, Math.max(0, (p - 0.1 - li * 0.06) / 0.28));
    block('WR4KTZ', sc, CX() | 0, (CY() - sc) | 0, '#6fe3a8', rev, p < 0.55 ? 1 : 0);
    if (p > 0.45) {
      const r1 = (CY() + sc * 4) | 0;
      const sub = '~ art made with code ~';
      text(sub, (CX() - (sub.length >> 1)) | 0, r1, '#f2cd6b', Math.min(1, (p - 0.45) / 0.2));
      const g2 = 'A S C I I   G A L L E R Y';
      text(g2, (CX() - (g2.length >> 1)) | 0, r1 + 2, '#9fb0a8', Math.min(1, (p - 0.6) / 0.2));
    }
  }

  function reveal(t, p) {
    title(t, 1); // hold title
    root.style.opacity = String(1 - p);
    // scatter dissolve
    const n = (p * cols * rows * 0.4) | 0;
    for (let i = 0; i < n; i++) put((Math.random() * cols) | 0, (Math.random() * rows) | 0, ' ', '#000');
  }

  const SCENES = [
    { d: 0.7, f: boot, gl: 0.05 },
    { d: 1.0, f: eye, gl: 0.04 },
    { d: 0.42, f: curtain, gl: 0.6 },
    { d: 0.58, f: (t, p) => wordScene('REWARD', t, '#ff2f2f'), gl: 0.18 },
    { d: 0.7, f: molecule, gl: 0.06 },
    { d: 0.52, f: (t, p) => wordScene('DOPAMINE', t, '#ff2f2f'), gl: 0.22 },
    { d: 0.85, f: spiral, gl: 0.08 },
    { d: 0.8, f: countdown, gl: 0.12 },
    { d: 0.5, f: crosshair, gl: 0.3 },
    { d: 1.35, f: title, gl: 0.05 },
    { d: 0.55, f: reveal, gl: 0.2 },
  ];
  const TOTAL = SCENES.reduce((s, x) => s + x.d, 0);

  /* ---------- loop ---------- */
  let start = 0, raf = 0, done = false;
  function finish() {
    if (done) return; done = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    root.style.transition = 'opacity .35s ease';
    root.style.opacity = '0';
    document.documentElement.classList.remove('intro-lock');
    setTimeout(() => root.remove(), 400);
  }
  function renderAt(el) {
    // find scene
    let acc = 0, idx = 0, st = 0;
    for (let i = 0; i < SCENES.length; i++) { if (el < acc + SCENES[i].d) { idx = i; st = el - acc; break; } acc += SCENES[i].d; }
    const S = SCENES[idx], p = st / S.d;
    // boundary glitch: ramp near cut points
    const edge = Math.min(st, S.d - st);
    const bg = edge < 0.12 ? (1 - edge / 0.12) * 0.7 : 0;
    const split = Math.min(1, S.gl + bg);

    // render scene into field
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'source-over'; fc.globalAlpha = 1;
    fc.fillStyle = '#000'; fc.fillRect(0, 0, fld.width, fld.height);
    fc.setTransform(dpr, 0, 0, dpr, 0, 0); fc.font = FONT; fc.textBaseline = 'middle'; fc.textAlign = 'center';
    g = fc;
    S.f(st, p);
    fc.globalAlpha = 1;

    // composite to main
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(fld, 0, 0);
    if (split > 0.02) {
      ctx.globalAlpha = Math.min(0.85, split);
      ghost('#ff2a2a', -split * 16 - 2);
      ghost('#18e0ff', split * 16 + 2);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (split > 0.05) tear(split);
    noise(bg * 0.5 + (S.gl > 0.4 ? 0.3 : 0));
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    barf.style.width = (el / TOTAL * 100).toFixed(1) + '%';
  }
  if (force) {
    window.__introRenderAt = (el) => { try { renderAt(el); return 'ok'; } catch (e) { return (e && e.stack) || String(e); } };
    window.__introStop = () => { done = true; cancelAnimationFrame(raf); };  // test hook: freeze loop, keep overlay
  }

  function frame(now) {
    if (done) return;
    if (!start) start = now;
    const el = (now - start) / 1000;
    if (el >= TOTAL) { finish(); return; }
    try { renderAt(el); } catch (e) { window.__introErr = (e && e.stack) || String(e); finish(); return; }
    raf = requestAnimationFrame(frame);
  }

  let rz = 0;
  function onResize() { clearTimeout(rz); rz = setTimeout(size, 120); }
  function onKey(e) { if (e.key === 'Escape') finish(); }
  skip.addEventListener('click', finish);
  window.addEventListener('resize', onResize);
  document.addEventListener('keydown', onKey);
  raf = requestAnimationFrame(frame);
})();
