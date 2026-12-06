/* "Shade Bobs" — soft blobs drift on looping paths, each one adding its glow to the last so the
   screen fills with banded, palette-cycled contours. An Amiga classic. Move to lead a bob around;
   tap to reseed the paths. */
ASCII.register('shadebobs', (() => {
  const { rng, clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 72, A = 0.5, N = COLS * ROWS, NB = 6, RAD = 6;

  function make(seed) {
    const r = rng(seed), b = [];
    for (let i = 0; i < NB; i++) b.push({ ax: 0.2 + r() * 0.26, ay: 0.2 + r() * 0.26, fx: 0.3 + r() * 0.8, fy: 0.3 + r() * 0.8, px: r() * 6.28, py: r() * 6.28 });
    return b;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.buf) { S.buf = new Float32Array(N); S.b = make(9); S.seed = 9; }
    for (const _ of I.taps) { S.seed = (S.seed * 22695477 + 1) & 0x7fffffff; S.b = make(S.seed); }
    const buf = S.buf, b = S.b;
    for (let i = 0; i < N; i++) buf[i] *= 0.9;                 // fade so overlaps build and decay
    for (let k = 0; k < NB; k++) {
      let cx, cy;
      if (k === 0 && I.over) { cx = I.x; cy = I.y; }
      else { cx = (0.5 + Math.sin(t * b[k].fx + b[k].px) * b[k].ax) * COLS; cy = (0.5 + Math.cos(t * b[k].fy + b[k].py) * b[k].ay) * ROWS; }
      const x0 = Math.max(0, (cx - RAD) | 0), x1 = Math.min(COLS - 1, (cx + RAD) | 0), y0 = Math.max(0, (cy - RAD) | 0), y1 = Math.min(ROWS - 1, (cy + RAD) | 0);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) * A, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
        if (d < RAD) buf[y * COLS + x] += (1 - d / RAD) * 0.5;  // additive soft splat
      }
    }
    for (let i = 0; i < N; i++) {
      const e = buf[i]; if (e < 0.06) continue;
      const hue = e * 1.5 + t * 0.6;                           // palette cycles with accumulated energy
      const v = clamp(0.3 + e * 0.6);
      const R = (0.5 + 0.5 * Math.sin(hue)) * 255, G = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, B = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
      g.setI(i, ramp(0.25 + v * 0.7), R * v, G * v, B * v);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 5, sim: true, wide: true, frame, weight: 'bold',
    hint: 'move to lead a bob · tap to reseed',
    bloom: { strength: 1.25, knee: 0.36, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.08, spread: 1.3 },
  };
})());
