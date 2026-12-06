/* "Neon City" — a rain-slick skyline at night: towers of lit windows, neon signs,
   drones streaking between buildings and the whole scene shivering in the reflection below.
   Move the pointer to pan the skyline; tap for a lightning flash. */
ASCII.register('neon-city', (() => {
  const { rng, clamp, mix, h01 } = ASCII.util;
  const COLS = 174, ROWS = 86, A = 0.5;
  const r = rng(2077);
  const SIGN = [[255, 60, 120], [80, 220, 255], [255, 200, 60], [180, 100, 255], [120, 255, 160]];
  const GROUND = Math.round(ROWS * 0.72);
  // three depth layers of buildings
  const LAYERS = [0, 1, 2].map((L) => {
    const bs = []; let x = -5;
    while (x < COLS + 5) { const w = 7 + (r() * 12 | 0), h = (8 + r() * (18 + L * 10)) * (0.7 + L * 0.3); bs.push({ x, w, h, sign: r() < 0.4 ? SIGN[(r() * SIGN.length) | 0] : null, seed: r() * 1e3 }); x += w + 1 + (r() * 3 | 0); }
    return bs;
  });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.pan ??= 0; S.drones ??= Array.from({ length: 7 }, () => ({ x: r() * COLS, y: 6 + r() * (GROUND - 16), v: (r() < 0.5 ? 1 : -1) * (8 + r() * 14), c: r() < 0.5 ? [255, 70, 70] : [255, 255, 220] })); S.flash ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.flash = 1;
    S.flash = Math.max(0, S.flash - dt * 1.4);
    if (I.over) S.pan = mix(S.pan, (I.nx - 0.5) * 30, 0.06);
    const flash = S.flash;

    // sky
    for (let y = 0; y < GROUND; y++) { const v = y / GROUND; for (let x = 0; x < COLS; x++) { const b = mix(6, 26, v) + flash * 120; g.setI(y * COLS + x, ASCII.gi('·'), b * 0.6 + flash * 30, b * 0.5 + flash * 30, b + 10 + flash * 40); } }
    for (let i = 0; i < 40; i++) { const x = (i * 53) % COLS, y = (i * 29) % (GROUND - 10); const tw = 0.4 + 0.6 * Math.sin(t * 2 + i); g.set(x, y, '·', 90 * tw, 95 * tw, 120 * tw, 1); }

    const drawCity = (toGround, mirror) => {
      LAYERS.forEach((bs, L) => {
        const px = S.pan * (0.3 + L * 0.35), dim = mirror ? 0.4 : 1, depth = 0.45 + L * 0.28;
        for (const b of bs) {
          const bx = b.x + px, top = GROUND - b.h;
          for (let x = bx; x < bx + b.w; x++) {
            if (x < 0 || x >= COLS) continue;
            for (let y = top | 0; y < GROUND; y++) {
              const ry = mirror ? GROUND + (GROUND - y) : y;
              if (ry < 0 || ry >= ROWS) continue;
              // window grid
              const win = ((x - (bx | 0)) % 2 === 1) && ((y - (top | 0)) % 2 === 1);
              let R = 10 * depth, Gc = 12 * depth, B = 20 * depth;
              if (win) { const on = h01((x * 3) | 0, (y * 3 + b.seed) | 0) > 0.42; if (on) { const fl = 0.6 + 0.4 * Math.sin(t * 3 + x + y); const warm = h01(x, y) > 0.5; R = (warm ? 255 : 120) * fl; Gc = (warm ? 210 : 220) * fl; B = (warm ? 120 : 255) * fl; } }
              R += flash * 60; Gc += flash * 60; B += flash * 70;
              const mz = mirror ? 0 : 2 + L;
              if (mirror) { const wob = Math.sin(t * 4 + x * 0.5) * 0.4; g.set(x + wob, ry, win ? '·' : '▓', R * dim, Gc * dim, B * dim, mz); }
              else g.set(x, ry, '█', R, Gc, B, mz);
            }
          }
          // neon sign band near the top
          if (b.sign && !mirror) { const sy = (top + 1) | 0; for (let x = bx + 1; x < bx + b.w - 1; x++) { if (x < 0 || x >= COLS) continue; const fl = 0.6 + 0.4 * Math.sin(t * 6 + b.seed); g.set(x, sy, '═', b.sign[0] * fl, b.sign[1] * fl, b.sign[2] * fl, 2 + L); } }
        }
      });
    };
    drawCity(GROUND, false);
    // wet reflection strip below the ground line
    for (let y = GROUND; y < ROWS; y++) for (let x = 0; x < COLS; x++) g.setI(y * COLS + x, ASCII.gi('·'), 8, 10, 20);
    drawCity(GROUND, true);

    // drones with light trails
    for (const d of S.drones) {
      d.x += d.v * dt; if (d.x < -3) d.x = COLS + 3; if (d.x > COLS + 3) d.x = -3;
      for (let k = 0; k < 5; k++) { const v = (1 - k / 5); g.set(d.x - Math.sign(d.v) * k, d.y, k ? '·' : '●', d.c[0] * v, d.c[1] * v, d.c[2] * v, 5); }
    }
    // rain
    for (let i = 0; i < 120; i++) { const x = (i * 71 + (t * 120 | 0)) % COLS, y = ((i * 37 + (t * 150 | 0)) % ROWS); g.set(x, y, '/', 80, 110, 150, 4); }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to pan · tap for lightning',
    bloom: { strength: 1.4, knee: 0.32, weights: [0.7, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.35 },
  };
})());
