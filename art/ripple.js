/* "Pond" — a sheet of water you can disturb.
   Drag to trail wakes across the surface; tap to drop a stone and watch the rings spread and bounce. */
ASCII.register('ripple', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 128, ROWS = 58, A = 0.5, LOOP = 1e9;
  const N = COLS * ROWS;

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    let cur = S.cur, prev = S.prev;
    if (!cur) { cur = S.cur = new Float32Array(N); prev = S.prev = new Float32Array(N); S.dropT = 0.1; }

    // ambient raindrops keep the surface alive
    S.dropT -= I.dt;
    if (S.dropT <= 0) {
      S.dropT = 0.9 + Math.random() * 1.4;
      const x = 3 + (Math.random() * (COLS - 6)) | 0, y = 3 + (Math.random() * (ROWS - 6)) | 0;
      cur[y * COLS + x] -= 11 + Math.random() * 5;
    }

    // disturbances
    if (I.down && I.x >= 0) {
      const x = I.x | 0, y = I.y | 0;
      if (x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1) cur[y * COLS + x] -= 9;
    }
    for (const tp of I.taps) {
      const cx = tp.x | 0, cy = tp.y | 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1 && Math.hypot(dx * A, dy) < 2.6) cur[y * COLS + x] -= 30;
      }
    }

    // wave step (sub-stepped so it's framerate-independent and lively)
    const steps = clamp(Math.round(I.dt / (1 / 45)), 1, 3);
    for (let s = 0; s < steps; s++) {
      for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
        const i = y * COLS + x;
        const v = (cur[i - 1] + cur[i + 1] + cur[i - COLS] + cur[i + COLS]) * 0.5 - prev[i];
        prev[i] = v * 0.978;   // damping
      }
      const tmp = S.cur; S.cur = cur = prev; S.prev = prev = tmp;
    }

    // shade by surface slope -> caustic sparkle. Calm water is dark; ripples catch the light.
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      const i = y * COLS + x;
      const sx = cur[i + 1] - cur[i - 1], sy = cur[i + COLS] - cur[i - COLS];
      const h = cur[i];
      const grad = sx * 0.9 + sy * 0.5;                 // slope toward the light
      const spec = clamp(grad * 0.24);                   // bright crests
      const lum = clamp(0.06 + spec * 1.0 + Math.abs(grad) * 0.12 + Math.abs(h) * 0.015);
      const R = lum * mix(6, 210, spec);
      const G = lum * mix(55, 245, spec);
      const B = lum * mix(100, 255, spec * 0.7 + 0.3);
      g.setI(i, ramp(clamp(lum * 1.2)), R, G, B);
    }
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 2, sim: true, frame, weight: 'bold', hint: 'drag to trail wakes · tap to drop a stone',
    bloom: { strength: 1.0, knee: 0.4, weights: [0.6, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 } };
})());
