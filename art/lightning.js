/* "Storm" — a dark sky of churning cloud and rain, split by forked lightning.
   Tap anywhere to call down a bolt to that spot; storms strike on their own too. */
ASCII.register('lightning', (() => {
  const { rng, clamp, mix, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 76, A = 0.5, LOOP = 1e9;
  const r = rng(13);

  function bolt(S, tx, ty) {
    const seg = [];
    let x = tx + (r() - 0.5) * 20, y = 0;
    const steps = 26;
    for (let k = 0; k < steps && y < ty; k++) {
      const f = k / steps;
      const nx = mix(x, tx, 0.25) + (r() - 0.5) * 9 * (1 - f * 0.5);
      const ny = y + ty / steps + r() * 2;
      seg.push([x, y, nx, ny]);
      if (r() < 0.22 && k > 2) {   // a fork
        let bx = nx, by = ny; const bl = 4 + (r() * 6 | 0), dir = (r() - 0.5) * 24;
        for (let b = 0; b < bl; b++) { const bx2 = bx + dir * 0.3 + (r() - 0.5) * 6, by2 = by + 3 + r() * 3; seg.push([bx, by, bx2, by2, 1]); bx = bx2; by = by2; }
      }
      x = nx; y = ny;
    }
    S.bolts.push({ seg, t: 0 });
    S.flash = 1;
  }

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.bolts ??= []; S.flash ??= 0; S.next ??= 0.6; S.rain ??= null;
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) bolt(S, tp.x, Math.max(tp.y, ROWS * 0.5));
    S.next -= dt; if (S.next <= 0) { S.next = 1.0 + r() * 1.8; bolt(S, 20 + r() * (COLS - 40), ROWS * (0.5 + r() * 0.35)); }

    const flash = S.flash;
    // churning clouds up top, lit by the flash
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const ny = y / ROWS;
      const cloud = fbm(x * 0.045 + t0 * 0.15, y * 0.07 - t0 * 0.05, 4);
      let lum = Math.pow(clamp(cloud - 0.3) / 0.7, 1.3) * (0.3 + 0.8 * flash) * clamp(1.1 - ny * 1.1);
      // rain streaks
      const rr = ((x * 2 + Math.floor((y * 3 + t0 * 90))) % 23);
      if (rr === 0 && ny > 0.1) lum = Math.max(lum, 0.14 + 0.3 * flash);
      if (lum < 0.03) continue;
      const R = mix(60, 150, flash) * lum, Gc = mix(80, 170, flash) * lum, B = mix(120, 210, flash) * lum;
      g.setI(y * COLS + x, ramp(clamp(lum)), R + 20 * lum, Gc + 25 * lum, B + 40 * lum);
    }
    // the bolts themselves
    for (const bo of S.bolts) {
      bo.t += dt; const life = clamp(1 - bo.t / 0.5);
      if (life <= 0) { bo.done = true; continue; }
      for (const s of bo.seg) {
        const n = Math.max(2, Math.round(Math.hypot((s[2] - s[0]) * A, s[3] - s[1])));
        const main = !s[4];
        for (let k = 0; k <= n; k++) { const f = k / n; const v = life * (main ? 1 : 0.6); g.set(mix(s[0], s[2], f), mix(s[1], s[3], f), main ? '#' : '|', 220 * v + 35, 230 * v + 35, 255 * v + 40, 8); }
      }
    }
    S.bolts = S.bolts.filter((b) => !b.done);
    S.flash *= 0.82;
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 0.1, sim: true, frame, weight: 'bold', hint: 'tap to call down the lightning',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.95, 0.8], exposure: 1.1, spread: 1.4 } };
})());
