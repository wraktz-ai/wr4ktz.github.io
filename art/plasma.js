/* "Plasma" — the demoscene classic: interfering sine fields in a cycling palette.
   Move the pointer to push a ripple through it; hold to make the colors churn faster. */
ASCII.register('plasma', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 68, A = 0.5, LOOP = 1e9;
  const CX = COLS / 2, CY = ROWS / 2;

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.phase ??= 0;
    S.phase += (I.down ? 2.6 : 1) * Math.min(I.dt, 0.05);
    const t = S.phase;
    const mx = I.over ? I.x : -999, my = I.over ? I.y : -999;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const fx = x * A;
        // pointer pushes a radial ripple
        let warp = 0;
        if (I.over) { const d = Math.hypot((x - mx) * A, y - my); warp = Math.sin(d * 0.5 - t * 4) * Math.exp(-d * 0.04) * 2.5; }
        let v = Math.sin(fx * 0.14 + t);
        v += Math.sin(y * 0.17 - t * 1.1);
        v += Math.sin((fx + y) * 0.1 + t * 0.7);
        v += Math.sin(Math.hypot(fx - CX * A, y - CY) * 0.18 - t * 1.3 + warp);
        v = v / 4 + warp * 0.15;                              // -1..1-ish
        const h = v * 3.14 + t * 0.5;
        const R = 0.5 + 0.5 * Math.sin(h);
        const Gc = 0.5 + 0.5 * Math.sin(h + 2.09);
        const B = 0.5 + 0.5 * Math.sin(h + 4.18);
        const lum = 0.55 + 0.45 * v;
        g.setI(y * COLS + x, ramp(clamp(lum)), R * 255, Gc * 255, B * 255);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: 60, still: 1, frame, weight: 'bold', hint: 'move to ripple it · hold to churn faster',
    bloom: { strength: 0.9, knee: 0.45, weights: [0.5, 0.7, 0.6, 0.4], exposure: 1.0, spread: 1.0 } };
})());
