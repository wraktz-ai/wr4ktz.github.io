/* "Rain" — glyphs falling in columns, bright head and a fading tail.
   Move the pointer to slow and brighten the streams near it; tap to send a shockwave
   that lights up everything it passes through. */
ASCII.register('matrix-rain', (() => {
  const { rng, clamp, h01 } = ASCII.util;
  const ramp = ASCII.ramp, gi = ASCII.gi;
  const COLS = 120, ROWS = 54, A = 0.5, LOOP = 14;
  const GL = ASCII.idx('0123456789ABCDEFGHKLMNPRTUVWXYZ:=*+<>|/\\?#$%&{}[]');
  const r = rng(4242);
  const cols0 = Array.from({ length: COLS }, (_, x) => ({
    y: -r() * ROWS, sp: 7 + r() * 16, len: 10 + (r() * 22 | 0), seed: (r() * 1e6) | 0
  }));

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    const cols = S.cols ??= cols0.map(c => ({ ...c }));
    S.rings ??= [];
    for (const tp of I.taps) { S.rings.push({ x: tp.x, y: tp.y, t }); if (S.rings.length > 5) S.rings.shift(); }

    const px = I.over ? I.x : -99, py = I.over ? I.y : -99;
    for (let x = 0; x < COLS; x++) {
      const c = cols[x];
      const near = I.over ? clamp(1 - Math.abs(x - px) / 9) : 0;    // pointer slows + brightens nearby columns
      c.y += c.sp * (1 - 0.7 * near) * I.dt;
      if (c.y - c.len > ROWS) { c.y = -(r() * 10); c.sp = 7 + r() * 16; c.len = 10 + (r() * 22 | 0); c.seed = (r() * 1e6) | 0; }
      const head = c.y;
      for (let k = 0; k < c.len; k++) {
        const y = (head - k) | 0;
        if (y < 0 || y >= ROWS) continue;
        const i = y * COLS + x;
        let lum = k === 0 ? 1.25 : clamp(1 - k / c.len) * 0.9;
        lum += near * 0.5;
        // shockwave rings brighten anything on their expanding front
        for (const rg of S.rings) {
          const age = t - rg.t; if (age < 0 || age > 1.3) continue;
          const d = Math.hypot((x - rg.x) * A, y - rg.y), front = age * 34;
          if (Math.abs(d - front) < 2.2) lum += (1 - age / 1.3) * 1.1;
        }
        if (lum < 0.05) continue;
        const gl = GL[(c.seed + y * 7 + (k === 0 ? (t * 9 | 0) : 0)) % GL.length];
        const white = k === 0 ? 0.8 : near * 0.3;
        const R = clamp(lum) * (40 + white * 200);
        const G = clamp(lum) * 255;
        const B = clamp(lum) * (90 + white * 160);
        g.setI(i, gl, R, clamp(lum) * 255, B);
        if (lum > 1) g.setI(i, gl, 180 + R, 255, 180 + B);          // blown-out head
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 4, sim: true, frame, weight: 'bold', hint: 'move to part the rain · tap for a shockwave',
    bloom: { strength: 1.1, knee: 0.35, weights: [0.7, 0.8, 0.6, 0.4], exposure: 1.0, spread: 1.1 } };
})());
