/* "Kaleidoscope" — a slowly turning pattern folded through mirror symmetry, the way a real
   kaleidoscope multiplies a handful of shapes into a flower. Move to spin and zoom it; tap to
   change how many mirrors. */
ASCII.register('kaleidoscope', (() => {
  const { clamp, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 86, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2;
  const NS = [6, 8, 10, 12];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.n ??= 0; S.zoom ??= 1; S.spin ??= 0;
    for (const _ of I.taps) S.n = (S.n + 1) % NS.length;
    const target = I.over ? 0.7 + I.ny * 1.1 : 1;
    S.zoom += (target - S.zoom) * 0.05;
    S.spin += (I.over ? (I.nx - 0.5) * 1.2 : 0.18) * Math.min(I.dt, 0.05);
    const N = NS[S.n], wedge = Math.PI * 2 / N, base = t * 0.25 + S.spin;
    for (let y = 0; y < ROWS; y++) {
      const dy = (y - CY);
      for (let x = 0; x < COLS; x++) {
        const dx = (x - CX) * A;
        let a = Math.atan2(dy, dx) - base;
        const r = Math.hypot(dx, dy) * 0.13 * S.zoom;
        // fold the angle into one mirrored wedge
        a = ((a % wedge) + wedge) % wedge;
        if (a > wedge / 2) a = wedge - a;
        const aw = a / (wedge * 0.5);                       // 0..1 across the mirrored wedge
        // a lattice of glass shards (rings × angular divisions) flowing outward
        const u = r * 1.7 - t * 0.8;
        const w2 = aw * 9.42 + Math.sin(r * 0.7 - t * 0.4) * 1.8 + fbm(r * 0.5 + 7, aw * 3, 2) * 2;
        const shard = Math.sin(u) * Math.cos(w2);
        const falloff = 1 - clamp(r / 8.5) * 0.55;
        const v = clamp((0.22 + Math.abs(shard) * 1.15) * falloff);
        if (v < 0.13) continue;
        const hue = Math.floor(shard * 2.3 + r * 0.35 + t * 0.22) * 1.1 + aw * 1.4;   // discrete glass colours
        const R = (0.5 + 0.5 * Math.sin(hue)) * 255;
        const G = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255;
        const B = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
        g.set(x, y, ramp(0.25 + v * 0.75), R * v, G * v, B * v, 0);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'move to spin and zoom · tap to change the mirrors',
    bloom: { strength: 1.2, knee: 0.36, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.08, spread: 1.3 },
  };
})());
