/* "Flow Field" — hundreds of particles swept along an invisible field of noise, laying down
   glowing streamlines that curl and braid. Move to stir in a vortex; tap to redraw the field. */
ASCII.register('flow', (() => {
  const { rng, clamp, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 72, A = 0.5, N = COLS * ROWS, NP = 1800;

  function spawn(S) {
    const r = S.r; S.px = new Float32Array(NP); S.py = new Float32Array(NP);
    for (let i = 0; i < NP; i++) { S.px[i] = r() * COLS; S.py[i] = r() * ROWS; }
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.inten) { S.inten = new Float32Array(N); S.hue = new Float32Array(N); S.r = rng(21); S.off = 0; spawn(S); }
    for (const _ of I.taps) { S.off += 10.7; spawn(S); }
    const inten = S.inten, hueB = S.hue, off = S.off, scale = 0.045;
    for (let i = 0; i < N; i++) inten[i] *= 0.945;               // fade the trails
    const vx = I.over ? I.x : -1, vy = I.over ? I.y : -1;
    for (let p = 0; p < NP; p++) {
      let x = S.px[p], y = S.py[p];
      const ang = fbm(x * scale + off, y * scale * 2 + off + t * 0.08, 4) * 12.566 + t * 0.15;
      let dx = Math.cos(ang), dy = Math.sin(ang);
      if (vx >= 0) {                                           // pointer adds a swirl
        const rx = (x - vx) * A, ry = y - vy, d = Math.hypot(rx, ry) + 0.001;
        if (d < 26) { const w = (1 - d / 26) * 1.6; dx += (-ry / d) * w; dy += (rx / d) * w; }
      }
      const sp = 0.9;
      x += dx * sp / A * 0.5; y += dy * sp;
      if (x < 0) x += COLS; else if (x >= COLS) x -= COLS;
      if (y < 0) y += ROWS; else if (y >= ROWS) y -= ROWS;
      S.px[p] = x; S.py[p] = y;
      const xi = x | 0, yi = y | 0, idx = yi * COLS + xi;
      inten[idx] = Math.min(1.6, inten[idx] + 0.6);
      hueB[idx] = ang * 0.5 + x * 0.015;
      if (S.r() < 0.0022) { S.px[p] = S.r() * COLS; S.py[p] = S.r() * ROWS; }  // respawn to keep it fresh
    }
    for (let i = 0; i < N; i++) {
      const v = inten[i]; if (v < 0.05) continue;
      const h = hueB[i] + t * 0.1, vv = clamp(v);
      const R = (0.5 + 0.5 * Math.sin(h)) * 255, G = (0.5 + 0.5 * Math.sin(h + 2.1)) * 255, B = (0.5 + 0.5 * Math.sin(h + 4.2)) * 255;
      g.setI(i, ramp(0.24 + vv * 0.76), R * vv + 18, G * vv + 18, B * vv + 22);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 5, sim: true, wide: true, frame, weight: 'bold',
    hint: 'move to stir a vortex · tap to redraw the field',
    bloom: { strength: 1.2, knee: 0.36, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.08, spread: 1.25 },
  };
})());
