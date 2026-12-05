/* "Aurora" — curtains of northern lights rippling over a dark ridge and a field of stars.
   Move the pointer across the sky to stir the curtains. */
ASCII.register('aurora', (() => {
  const { clamp, mix, fbm, h01, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 170, ROWS = 76, A = 0.5, LOOP = 1e9;
  const HORIZON = ROWS - 12;

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    const mx = I.over ? I.nx : -9;
    const t = t0 * 0.35;
    for (let y = 0; y < HORIZON; y++) {
      const ny = y / HORIZON;
      for (let x = 0; x < COLS; x++) {
        const nx = x / COLS;
        // stars
        const hs = h01(x * 53 + 9, y * 97 + 3);
        if (hs > 0.993) { const v = (hs - 0.993) / 0.007; g.setI(y * COLS + x, ramp(v * 0.8), 200 * v, 215 * v, 255 * v); }
        // curtains: vertical sheets whose base drifts with noise, brightest near their lower edge
        let stir = 0;
        if (I.over) { const d = Math.abs(nx - mx); stir = Math.exp(-d * d * 30) * Math.sin(t0 * 6 - d * 20) * 0.12; }
        const sheet = fbm(nx * 4 + t, t * 0.6, 3) + stir;      // where the curtain hangs
        const base = 0.22 + 0.5 * sheet;                       // 0..1 height of the glow
        const ribbon = Math.exp(-Math.pow((ny - base) / 0.22, 2));
        const rays = Math.pow(0.5 + 0.5 * Math.sin(nx * 90 + noise(nx * 10, t) * 12 - t * 2), 1.6);  // vertical streaks
        const fold = 0.35 + 0.65 * rays;
        let lum = ribbon * fold * (0.85 + 0.25 * fbm(nx * 12 + 4, ny * 6 - t * 2, 2)) * 1.6;
        lum *= smoothFade(ny);
        if (lum < 0.04) continue;
        // green low, fading up through teal to a magenta crown
        const up = clamp((ny - (base - 0.28)) / 0.3);          // 0 at top of curtain … 1 lower
        const crown = clamp((base - 0.08 - ny) * 4);           // the very top edge
        const R = (mix(120, 30, up) + crown * 180) * lum;
        const Gc = (mix(150, 255, up)) * lum;
        const B = (mix(230, 120, up) + crown * 160) * lum;
        const i = y * COLS + x;
        g.setI(i, ramp(clamp(lum * 1.2)), R, Gc, B);
      }
    }
    // dark ridge silhouette
    for (let x = 0; x < COLS; x++) {
      const h = HORIZON + 2 + Math.round(fbm(x * 0.05, 10, 3) * 7 + 2 * Math.sin(x * 0.03));
      for (let y = Math.max(0, h); y < ROWS; y++) g.setI(y * COLS + x, ramp(0.06), 10, 14, 20);
    }
  }
  function smoothFade(ny) { return clamp(1 - Math.pow(ny, 3)) * clamp(ny * 4); }

  return { cols: COLS, rows: ROWS, loop: 60, still: 1.5, frame, weight: 'bold', hint: 'move across the sky to stir the lights',
    bloom: { strength: 1.2, knee: 0.35, weights: [0.7, 0.9, 0.8, 0.6], exposure: 1.05, spread: 1.4 } };
})());
