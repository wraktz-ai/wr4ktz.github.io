/* "Voronoi" — drifting seed points carve the plane into cells, like cooling cracks or stained
   glass, each cell shaded from its seed and the borders lit where two cells meet. Drag to pull a
   seed around; tap to scatter them. */
ASCII.register('voronoi', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 72, A = 0.5, K = 16;

  function make(seed) {
    const r = rng(seed), s = [];
    for (let i = 0; i < K; i++) {
      const h = i / K * 6.2832 + r() * 0.4;
      s.push({ bx: 0.08 + 0.84 * r(), by: 0.1 + 0.8 * r(), ph: r() * 6.28, sp: 0.15 + r() * 0.4, amp: 0.05 + r() * 0.09,
        col: [(0.45 + 0.55 * Math.sin(h)) * 255, (0.45 + 0.55 * Math.sin(h + 2.1)) * 255, (0.45 + 0.55 * Math.sin(h + 4.2)) * 255] });
    }
    return s;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.seeds ??= make(7); S.seed ??= 7;
    for (const _ of I.taps) { S.seed = (S.seed * 1664525 + 1013904223) & 0x7fffffff; S.seeds = make(S.seed); }
    const s = S.seeds;
    const P = s.map((o) => [(o.bx + Math.cos(t * o.sp + o.ph) * o.amp) * COLS, (o.by + Math.sin(t * o.sp * 1.1 + o.ph) * o.amp) * ROWS]);
    if (I.over && I.down) {
      let best = -1, bd = 1e9;
      for (let i = 0; i < K; i++) { const dx = (P[i][0] - I.x) * A, dy = P[i][1] - I.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { s[best].bx = clamp(I.nx, 0.02, 0.98); s[best].by = clamp(I.ny, 0.02, 0.98); s[best].amp *= 0.85; }
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        let d1 = 1e9, d2 = 1e9, n1 = 0;
        for (let i = 0; i < K; i++) { const dx = (x - P[i][0]) * A, dy = y - P[i][1], d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; n1 = i; } else if (d < d2) d2 = d; }
        const edge = clamp(1 - (Math.sqrt(d2) - Math.sqrt(d1)) / 1.5);
        const c = s[n1].col, dd = clamp(Math.sqrt(d1) / 24), shade = 0.4 + (1 - dd) * 0.5;
        let R = c[0] * shade, G = c[1] * shade, B = c[2] * shade;
        if (edge > 0.2) { const e = (edge - 0.2) / 0.8; R = mix(R, 255, e); G = mix(G, 255, e); B = mix(B, 255, e); }
        g.set(x, y, ramp(0.3 + shade * 0.4 + edge * 0.4), R, G, B, 0);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'drag to pull a seed · tap to scatter',
    bloom: { strength: 1.0, knee: 0.42, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 },
  };
})());
