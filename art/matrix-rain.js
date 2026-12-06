/* "Rain" — digital rain in half-width katakana, falling in depth-layered streams
   with bright white heads, mutating glyphs, and glitch flicker.
   Move the pointer to part and slow the rain around it, tap for a shockwave that
   lights up everything it passes, and press-and-hold to make the code resolve into a word. */
ASCII.register('matrix-rain', (() => {
  const { rng, clamp } = ASCII.util;
  const idx = ASCII.idx;
  const COLS = 120, ROWS = 56, A = 0.5;
  // Authentic "digital rain" pool: half-width katakana + digits + a few latin & symbols.
  const GL = idx(ASCII.KANA + ASCII.KANA + '0123456789' + 'ABCDEFGHJKLMNPRSTUVWXYZ' + ':.=*+<>|-¤');
  const NG = GL.length;
  const r = rng(4242);

  // 5x7 bitmap font for the hidden word revealed on hold.
  const FONT = {
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  };
  const WORD = 'WR4KTZ';
  const MASK = new Uint8Array(COLS * ROWS);          // 1 = word stroke · 2 = inside the letters (kept dark)
  const LOGO = [];                                   // {x,y} stroke cells, centered, scaled 2×
  (() => {
    const SC = 3, lw = 5 * SC, lh = 7 * SC, gap = 3;
    const total = WORD.length * lw + (WORD.length - 1) * gap;
    const ox = ((COLS - total) / 2) | 0, oy = ((ROWS - lh) / 2) | 0;
    WORD.split('').forEach((ch, li) => {
      const rows = FONT[ch], bx = ox + li * (lw + gap);
      for (let ry = 0; ry < lh; ry++) for (let rx = 0; rx < lw; rx++) {
        const X = bx + rx, Y = oy + ry; if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
        const on = rows[(ry / SC) | 0][(rx / SC) | 0] === '1', i = Y * COLS + X;
        MASK[i] = on ? 1 : 2;
        if (on) LOGO.push({ x: X, y: Y });
      }
    });
  })();

  function reset(c, soft) {
    c.depth = r();                                   // 0 far … 1 near
    c.y = soft ? -r() * 14 : -r() * ROWS;
    c.sp = 6 + c.depth * 22;                          // near streams fall faster
    c.len = 7 + (c.depth * 26 | 0);                   // … and run longer
    c.bright = 0.3 + c.depth * 0.8;
    c.seed = (r() * 1e6) | 0;
    c.row = undefined;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    const cols = S.cols ??= Array.from({ length: COLS }, () => { const c = {}; reset(c); return c; });
    const gc = S.gc ??= new Uint8Array(COLS * ROWS);  // current glyph per cell (mutates in place)
    S.rings ??= []; S.rev ??= 0;
    const dt = Math.min(I.dt, 0.05);

    for (const tp of I.taps) { S.rings.push({ x: tp.x, y: tp.y, t }); if (S.rings.length > 6) S.rings.shift(); }
    // press-and-hold resolves the rain into the hidden word
    S.rev = clamp(S.rev + (I.down ? 1 : -1.4) * dt * 2.2);

    const px = I.over ? I.x : -99;
    const dim = 1 - S.rev * 0.92;                    // rain fades to near-black as the word resolves

    for (let x = 0; x < COLS; x++) {
      const c = cols[x];
      const fl = I.over ? clamp(1 - Math.abs(x - px) / 11) : 0;   // pointer "flashlight"
      c.y += c.sp * (1 - 0.68 * fl) * dt;
      // assign fresh glyphs to every row the head has newly swept through
      const hy = c.y | 0;
      if (c.row === undefined) c.row = hy - 1;
      for (let yy = Math.max(c.row + 1, 0); yy <= hy && yy < ROWS; yy++)
        gc[yy * COLS + x] = GL[(c.seed + yy * 7 + (r() * NG | 0)) % NG];
      c.row = hy;
      if (c.y - c.len > ROWS) { reset(c, true); continue; }

      const head = c.y;
      for (let k = 0; k < c.len; k++) {
        const y = (head - k) | 0;
        if (y < 0 || y >= ROWS) continue;
        const i = y * COLS + x;
        let lum = (k === 0 ? 1.35 : clamp(1 - k / c.len) * 0.95) * c.bright;
        lum += fl * 0.6;
        // shimmer: trailing glyphs occasionally mutate
        if (k > 0 && r() < 0.8 * dt) gc[i] = GL[(r() * NG) | 0];
        let gl = k === 0 ? GL[(c.seed + y * 7 + (t * 12 | 0)) % NG] : gc[i];
        // shockwave rings brighten their expanding front
        for (const rg of S.rings) {
          const age = t - rg.t; if (age < 0 || age > 1.4) continue;
          const d = Math.hypot((x - rg.x) * A, y - rg.y);
          if (Math.abs(d - age * 38) < 2.4) lum += (1 - age / 1.4) * 1.3;
        }
        const glitch = r() < 0.0045 ? 1 : 0;                        // stray white flicker
        const w = (k === 0 ? 0.85 : 0) + fl * 0.4 + glitch;         // whiteness 0..1
        if (MASK[i] === 2) lum *= (1 - S.rev);                       // keep the letters' negative space dark
        lum *= dim;
        if (lum < 0.05) continue;
        const L = clamp(lum);
        g.setI(i, gl, L * (45 + w * 210), L * 255, L * (95 + w * 165));
      }
    }
    // the hidden word, painted bright over the dimmed rain while held
    if (S.rev > 0.02) for (const p of LOGO) {
      const i = p.y * COLS + p.x; if (gc[i] === 0) gc[i] = GL[(p.x * 7 + p.y) % NG];
      const L = clamp(0.4 + S.rev * 0.5), wl = clamp(0.25 + S.rev * 0.6);
      g.setI(i, gc[i], L * (60 + wl * 195), L * 255, L * (110 + wl * 145));
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 14, still: 3, sim: true, frame, weight: 'bold',
    hint: 'move to part the rain · hold to resolve it · tap for a shockwave',
    bloom: { strength: 1.15, knee: 0.33, weights: [0.7, 0.85, 0.65, 0.45], exposure: 1.0, spread: 1.15 },
  };
})());
