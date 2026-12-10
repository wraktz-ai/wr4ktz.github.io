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
  const hstyle = document.createElement('style');
  hstyle.textContent = '@keyframes introSndPulse{0%,100%{opacity:.55}50%{opacity:1}}.intro-sound{animation:introSndPulse 1.1s ease-in-out infinite}';
  document.head.appendChild(hstyle);
  const hint = document.createElement('div');
  hint.className = 'intro-sound';
  hint.textContent = '▶ tap anywhere — sr20det';
  hint.setAttribute('style', 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:5;font:700 15px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em;color:#6fe3a8;text-transform:uppercase;pointer-events:none;text-shadow:0 0 10px #000,0 0 18px #0a3;white-space:nowrap');
  root.appendChild(cv);
  root.appendChild(bar);
  root.appendChild(skip);
  root.appendChild(hint);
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
  let audio = null, actx = null, media = null, prepared = false, mediaReady = false, wantPlay = false;
  function finish() {
    if (done) return; done = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('pointerdown', armAudio);
    window.removeEventListener('keydown', armAudio);
    window.removeEventListener('touchstart', armAudio);
    stopAudio();
    root.style.transition = 'opacity .35s ease';
    root.style.opacity = '0';
    document.documentElement.classList.remove('intro-lock');
    setTimeout(() => root.remove(), 400);
  }

  /* ---------- SR20DET engine + breakcore ----------
     Rendered offline to a WAV and played through an <audio> element, so it works on iOS
     even with the ringer/silent switch off (Web Audio alone is muted by that switch). */
  function scheduleSynth(ac, master, base) {
    const nb = ac.createBuffer(1, (ac.sampleRate * 2) | 0, ac.sampleRate);
    { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const noiseSrc = () => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; return s; };
    const shaper = (k) => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } const ws = ac.createWaveShaper(); ws.curve = c; ws.oversample = '4x'; return ws; };

    // ===== SR20DET: gruff inline-4 + the turbo that makes it an SR20 =====
    const eng = ac.createGain(); eng.gain.value = 0.5;
    const eDist = shaper(1.8), eLP = ac.createBiquadFilter(); eLP.type = 'lowpass'; eLP.frequency.value = 2000;
    eng.connect(eDist); eDist.connect(eLP); eLP.connect(master);
    const o1 = ac.createOscillator(); o1.type = 'sawtooth';
    const o2 = ac.createOscillator(); o2.type = 'square';
    const sub = ac.createOscillator(); sub.type = 'sine';
    const g1 = ac.createGain(); g1.gain.value = 0.5; const g2 = ac.createGain(); g2.gain.value = 0.24; const gs = ac.createGain(); gs.gain.value = 0.6;
    o1.connect(g1); o2.connect(g2); sub.connect(gs); g1.connect(eng); g2.connect(eng); gs.connect(eng);
    const combN = noiseSrc(), combBP = ac.createBiquadFilter(); combBP.type = 'bandpass'; combBP.Q.value = 0.8;
    const combG = ac.createGain(); combG.gain.value = 0.07; combN.connect(combBP); combBP.connect(combG); combG.connect(eng);
    // turbo spool whistle — the signature; resonant but rounded (master low-pass keeps it off the ice-pick band)
    const turbo = ac.createOscillator(); turbo.type = 'triangle';
    const turbo2 = ac.createOscillator(); turbo2.type = 'sine';           // octave shimmer
    const tG = ac.createGain(); tG.gain.value = 0;
    const tBP = ac.createBiquadFilter(); tBP.type = 'bandpass'; tBP.frequency.value = 1800; tBP.Q.value = 2.5;
    turbo.connect(tG); turbo2.connect(tG); tG.connect(tBP); tBP.connect(master);
    [o1, o2, sub, combN, turbo, turbo2].forEach((o) => o.start(base));

    const fire = (rpm) => rpm / 60 * 2;                       // inline-4, 4-stroke
    function rev(t, a, b, d) {
      const fa = fire(a), fb = fire(b);
      for (const o of [o1, o2]) { o.frequency.setValueAtTime(fa, t); o.frequency.exponentialRampToValueAtTime(fb, t + d); }
      sub.frequency.setValueAtTime(fa / 2, t); sub.frequency.exponentialRampToValueAtTime(fb / 2, t + d);
      combBP.frequency.setValueAtTime(fa * 2 + 90, t); combBP.frequency.exponentialRampToValueAtTime(fb * 2 + 90, t + d);
      // spool: whistle climbs in pitch and level with rpm
      const wa = 1100 + a * 0.42, wb = 1100 + b * 0.42;
      turbo.frequency.setValueAtTime(wa, t); turbo.frequency.exponentialRampToValueAtTime(wb, t + d);
      turbo2.frequency.setValueAtTime(wa * 2, t); turbo2.frequency.exponentialRampToValueAtTime(wb * 2, t + d);
      tBP.frequency.setValueAtTime(wa, t); tBP.frequency.exponentialRampToValueAtTime(wb, t + d);
      tG.gain.setValueAtTime(Math.min(0.085, a / 90000), t); tG.gain.linearRampToValueAtTime(Math.min(0.1, b / 72000), t + d);
      eLP.frequency.setValueAtTime(1500 + a * 0.26, t); eLP.frequency.linearRampToValueAtTime(1600 + b * 0.34, t + d);
    }
    function flutter(t, rpm) {                                 // compressor surge "br-br-br" on lift — the SR20 stutter
      const dur = 0.2;
      const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.setValueAtTime(30, t); lfo.frequency.linearRampToValueAtTime(15, t + dur);
      const depth = ac.createGain(); depth.gain.value = 0.5;
      const gate = ac.createGain(); gate.gain.value = 0.5;     // 0.5 ± 0.5 -> hard on/off chatter
      lfo.connect(depth); depth.connect(gate.gain);
      const s = noiseSrc(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.5;
      bp.frequency.setValueAtTime(2000, t); bp.frequency.exponentialRampToValueAtTime(950, t + dur);
      const wo = ac.createOscillator(); wo.type = 'sawtooth';
      wo.frequency.setValueAtTime(fire(rpm), t); wo.frequency.exponentialRampToValueAtTime(fire(Math.max(1400, rpm * 0.45)), t + dur);
      const amp = ac.createGain(); amp.gain.setValueAtTime(0.0001, t); amp.gain.linearRampToValueAtTime(0.16, t + 0.02); amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(bp); bp.connect(gate); wo.connect(gate); gate.connect(amp); amp.connect(master);
      lfo.start(t); lfo.stop(t + dur + 0.05); s.start(t); s.stop(t + dur + 0.05); wo.start(t); wo.stop(t + dur + 0.05);
    }
    function bov(t) {                                          // blow-off vent "pshhh" on lift
      const s = noiseSrc(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
      bp.frequency.setValueAtTime(2600, t); bp.frequency.exponentialRampToValueAtTime(600, t + 0.26);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + 0.34);
    }
    let t = base + 0.05;
    rev(t, 1050, 1050, 0.2); t += 0.2;
    const pulls = [[1050, 6600, 0.5], [1500, 7000, 0.46], [1200, 6200, 0.52], [1900, 7300, 0.42], [1300, 7500, 0.46], [1500, 6600, 0.5], [1700, 7700, 0.44], [1400, 7000, 0.5]];
    let pi = 0;
    while (t < base + TOTAL - 0.6) { const [a, b, d] = pulls[pi++ % pulls.length]; rev(t, a, b, d); t += d; flutter(t, b); bov(t + 0.04); rev(t, b, Math.max(1200, a), 0.14); t += 0.16; }
    rev(t, 7000, 7900, 0.6);

    // ===== breakcore drums (mid/high so phone speakers reproduce it) =====
    const drums = ac.createGain(); drums.gain.value = 0.62; const dDist = shaper(1.1); const dLP = ac.createBiquadFilter(); dLP.type = 'lowpass'; dLP.frequency.value = 5200; drums.connect(dDist); dDist.connect(dLP); dLP.connect(master);
    const kick = (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); g.connect(drums); o.start(t); o.stop(t + 0.18); };
    const snare = (t, v) => { const s = noiseSrc(), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.9; const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); s.connect(bp); bp.connect(g); g.connect(drums); const o = ac.createOscillator(), og = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); og.gain.setValueAtTime(v * 0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(og); og.connect(drums); s.start(t); s.stop(t + 0.14); o.start(t); o.stop(t + 0.1); };
    const hat = (t, v) => { const s = noiseSrc(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5500; const bp = ac.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 9000; const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03); s.connect(hp); hp.connect(bp); bp.connect(g); g.connect(drums); s.start(t); s.stop(t + 0.05); };
    const step = 60 / 178 / 4, end = base + TOTAL;
    let dt = base + 0.1, n = 0;
    while (dt < end) {
      const s16 = n % 16;
      if (s16 === 0 || s16 === 3 || s16 === 8 || s16 === 10) kick(dt, 0.8);
      if (s16 === 4 || s16 === 12) snare(dt, 0.62);
      if (Math.random() < 0.22) hat(dt, 0.07 + Math.random() * 0.07);
      if (Math.random() < 0.12) { const rolls = 2 + ((Math.random() * 5) | 0), rs = step / rolls; for (let k = 0; k < rolls; k++) (Math.random() < 0.5 ? snare : kick)(dt + k * rs, 0.4 + Math.random() * 0.28); }
      dt += step; n++;
    }
  }

  function bufferToWav(buf) {
    const nch = Math.min(2, buf.numberOfChannels), len = buf.length, sr = buf.sampleRate;
    const blockAlign = nch * 2, dataLen = len * blockAlign;
    const ab = new ArrayBuffer(44 + dataLen), dv = new DataView(ab); let o = 0;
    const ws = (s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o++, s.charCodeAt(i)); };
    const u32 = (v) => { dv.setUint32(o, v, true); o += 4; }, u16 = (v) => { dv.setUint16(o, v, true); o += 2; };
    ws('RIFF'); u32(36 + dataLen); ws('WAVE'); ws('fmt '); u32(16); u16(1); u16(nch); u32(sr); u32(sr * blockAlign); u16(blockAlign); u16(16); ws('data'); u32(dataLen);
    const chs = []; for (let c = 0; c < nch; c++) chs.push(buf.getChannelData(c));
    for (let i = 0; i < len; i++) for (let c = 0; c < nch; c++) { let s = Math.max(-1, Math.min(1, chs[c][i])); dv.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return new Blob([ab], { type: 'audio/wav' });
  }

  function prepareAudio() {                 // render the track offline, wire it to an <audio> element
    if (prepared) return; prepared = true;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) { realtimeFallback(); return; }
    const sr = 44100, dur = TOTAL + 0.5;
    let oac; try { oac = new OAC(2, Math.ceil(sr * dur), sr); } catch (e) { realtimeFallback(); return; }
    const master = oac.createGain(); master.gain.value = 0.0001;
    const mLP = oac.createBiquadFilter(); mLP.type = 'lowpass'; mLP.frequency.value = 6500; mLP.Q.value = 0.5;
    const lim = oac.createDynamicsCompressor();
    lim.threshold.value = -18; lim.knee.value = 10; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.15;
    master.connect(mLP); mLP.connect(lim); lim.connect(oac.destination);
    master.gain.linearRampToValueAtTime(0.32, 0.2);
    master.gain.setValueAtTime(0.32, dur - 0.35); master.gain.linearRampToValueAtTime(0.0001, dur - 0.02);
    try { scheduleSynth(oac, master, 0.05); } catch (e) { realtimeFallback(); return; }
    oac.startRendering().then((rendered) => {
      try {
        const url = URL.createObjectURL(bufferToWav(rendered));
        media = document.createElement('audio');
        media.src = url; media.loop = true; media.preload = 'auto'; media.volume = 1;
        media.setAttribute('playsinline', ''); media.playsInline = true; media.style.display = 'none';
        (document.body || document.documentElement).appendChild(media);
        mediaReady = true;
        if (wantPlay) playMedia();
        else { const p = media.play(); if (p && p.then) p.then(() => { try { hint.remove(); } catch (e) {} }).catch(() => {}); }  // opportunistic (desktop)
      } catch (e) { realtimeFallback(); }
    }).catch(() => { realtimeFallback(); });
  }
  function playMedia() {
    if (done) return;
    if (!media || !mediaReady) { wantPlay = true; return; }
    const p = media.play();
    if (p && p.then) p.then(() => { try { hint.remove(); } catch (e) {} }).catch(() => {});
    else { try { hint.remove(); } catch (e) {} }
  }
  function realtimeFallback() {              // only if OfflineAudioContext/WAV is unavailable
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || audio || done) return;
    try { actx = new AC(); } catch (e) { return; }
    const go = () => { if (actx.state !== 'running' || audio) return; const master = actx.createGain(); master.gain.value = 0.0001; const mLP = actx.createBiquadFilter(); mLP.type = 'lowpass'; mLP.frequency.value = 6500; mLP.Q.value = 0.5; const lim = actx.createDynamicsCompressor(); lim.threshold.value = -18; lim.knee.value = 10; lim.ratio.value = 12; master.connect(mLP); mLP.connect(lim); lim.connect(actx.destination); master.gain.linearRampToValueAtTime(0.32, actx.currentTime + 0.25); try { scheduleSynth(actx, master, actx.currentTime + 0.05); } catch (e) {} audio = { stop() { try { master.gain.linearRampToValueAtTime(0, actx.currentTime + 0.2); } catch (e) {} } }; try { hint.remove(); } catch (e) {} };
    try { const p = actx.resume(); if (p && p.then) p.then(go).catch(() => {}); } catch (e) {}
    go();
  }
  function armAudio() {                      // first user gesture (required on mobile)
    if (done) return;
    if (media || mediaReady) playMedia();
    else { wantPlay = true; realtimeFallback(); }
  }
  function stopAudio() {
    if (media) { try { const m = media; let v = m.volume; const iv = setInterval(() => { v -= 0.14; if (v <= 0) { try { m.pause(); } catch (e) {} clearInterval(iv); } else m.volume = Math.max(0, v); }, 30); } catch (e) { try { media.pause(); } catch (_) {} } }
    try { if (audio) audio.stop(); } catch (e) {}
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
  window.addEventListener('pointerdown', armAudio, { passive: true });
  window.addEventListener('keydown', armAudio);
  window.addEventListener('touchstart', armAudio, { passive: true });
  prepareAudio();   // render the track now; autoplay where allowed, first touch unlocks on mobile
  raf = requestAnimationFrame(frame);
})();
