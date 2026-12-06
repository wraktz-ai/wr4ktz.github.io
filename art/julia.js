/* "Julia" — an animated Julia-set fractal whose parameter c drifts in a slow orbit, so the
   filaments endlessly bloom and dissolve. Move the pointer to steer c; tap to change the palette. */
ASCII.register('julia', (() => {
  const { clamp, mix, smooth } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 72, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, ASPECT = (COLS * A) / ROWS;
  const MAXIT = 64;
  // a tour of lacy, frame-filling Julia-set parameters (dendrites & spirals read richest)
  const CS = [[-0.4, 0.6], [-0.70176, -0.3842], [-0.7269, 0.1889], [-0.123, 0.745], [-0.835, -0.2321], [0.0, 0.8], [-0.52, 0.57]];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.pal ??= 0;
    for (const _ of I.taps) S.pal = (S.pal + 1) % 5;
    const f = t * 0.045, i0 = Math.floor(f) % CS.length, i1 = (i0 + 1) % CS.length, k = smooth(0, 1, f - Math.floor(f));
    let cr = mix(CS[i0][0], CS[i1][0], k), ci = mix(CS[i0][1], CS[i1][1], k);
    if (I.over) { cr = mix(cr, (I.nx * 2 - 1), 0.7); ci = mix(ci, (I.ny * 2 - 1), 0.7); }
    const hbase = S.pal * 1.25 + t * 0.15, zoom = 1.18;
    for (let y = 0; y < ROWS; y++) {
      const iy = (y - CY) / (ROWS * 0.5) * zoom;
      for (let x = 0; x < COLS; x++) {
        const ix = (x - CX) / (COLS * 0.5) * zoom * ASPECT;
        let zr = ix, zi = iy, it = 0, zr2 = zr * zr, zi2 = zi * zi;
        for (; it < MAXIT && zr2 + zi2 <= 4; it++) { zi = 2 * zr * zi + ci; zr = zr2 - zi2 + cr; zr2 = zr * zr; zi2 = zi * zi; }
        if (it >= MAXIT) continue;                              // the set body stays dark — a clean silhouette
        const sm = it + 1 - Math.log(Math.log(Math.sqrt(zr2 + zi2))) / Math.LN2;   // smooth iteration
        const h = sm * 0.15 + hbase;                            // concentric colour bands, slowly drifting
        const v = clamp(0.32 + sm / MAXIT * 2.7);
        g.setI(y * COLS + x, ramp(v), (0.5 + 0.5 * Math.sin(h)) * 255 * v + 22, (0.5 + 0.5 * Math.sin(h + 2.1)) * 255 * v + 16, (0.5 + 0.5 * Math.sin(h + 4.2)) * 255 * v + 32);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to steer the fractal · tap to change the palette',
    bloom: { strength: 1.25, knee: 0.35, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.1, spread: 1.25 },
  };
})());
