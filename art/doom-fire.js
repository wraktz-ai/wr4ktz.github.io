/* "Fire" — the PSX DOOM fire routine, by hand.
   A heat buffer climbs and cools into smoke. Drag to pour more fire where you point;
   tap to set off an ember-blast. */
ASCII.register('doom-fire', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 64, A = 0.5, LOOP = 8, MAX = 36;

  // fire palette (index 0..MAX): black -> red -> orange -> yellow -> white
  const PAL = [];
  for (let i = 0; i <= MAX; i++) {
    const v = i / MAX;
    const R = clamp(v * 3) * 255;
    const G = clamp(v * 2.1 - 0.35) * 255;
    const B = clamp(v * 3.2 - 2.1) * 255;
    PAL.push([R, G, B]);
  }

  function seed(H) { const base = (ROWS - 1) * COLS; for (let x = 0; x < COLS; x++) H[base + x] = MAX; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    let H = S.H;
    if (!H) { H = S.H = new Float32Array(COLS * ROWS); seed(H); }

    // pour heat under the pointer while held
    if (I.down && I.x >= 0) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) {
        const x = (I.x | 0) + dx, y = (I.y | 0) + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS && Math.hypot(dx, dy * 1.6) < 3.2) H[y * COLS + x] = MAX;
      }
    }
    // tap -> ember blast
    for (const tp of I.taps) {
      const cx = tp.x | 0, cy = tp.y | 0, rad = 7;
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad * 2; dx <= rad * 2; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.hypot(dx * A, dy);
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS && d < rad) H[y * COLS + x] = Math.max(H[y * COLS + x], MAX * (1 - d / rad));
      }
    }

    seed(H);
    // propagate upward with random decay + wind
    for (let y = ROWS - 1; y > 0; y--) {
      for (let x = 0; x < COLS; x++) {
        const below = H[y * COLS + x];
        if (below <= 0) { continue; }
        const rnd = Math.random();
        const decay = rnd * 1.9 + (y < ROWS * 0.4 ? 0.5 : 0);        // cools faster up high -> smoke
        const wind = (rnd * 3 | 0) - 1;
        const nx = clamp(x + wind, 0, COLS - 1) | 0;
        H[(y - 1) * COLS + nx] = Math.max(0, below - decay);
      }
    }

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const h = H[y * COLS + x];
      if (h < 1.2) continue;
      const [R, G, B] = PAL[Math.min(MAX, h | 0)];
      g.setI(y * COLS + x, ramp(clamp(h / MAX * 1.05)), R, G, B);
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 2.5, sim: true, frame, weight: 'bold', hint: 'drag to pour fire · tap to blast embers',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.8, 1.0, 0.9, 0.6], exposure: 1.1, spread: 1.3 } };
})());
