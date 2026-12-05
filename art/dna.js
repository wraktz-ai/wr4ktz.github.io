/* "DNA" — a double helix turning in space, its base pairs color-coded (A·T, G·C).
   Drag to spin it and tip it; tap to resequence. */
ASCII.register('dna', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 96, ROWS = 76, A = 0.5, LOOP = 1e9, RUNGS = 30;
  const CX = COLS / 2;
  const BASES = [[90, 170, 255], [255, 90, 120], [120, 255, 160], [255, 210, 90]];  // A T G C
  const r = rng(4);
  let seq = Array.from({ length: RUNGS }, () => (r() * 4) | 0);

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.rot ??= 0; S.vel ??= 1.1; S.tilt ??= 0;
    if (I.down) { const w = I.dx * 0.03; S.rot += w; S.vel = w / Math.max(I.dt, 0.001); S.tilt = clamp(S.tilt - I.dy * 0.01, -0.4, 0.4); }
    else { S.rot += S.vel * I.dt; S.vel = mix(S.vel, 1.1, 1 - Math.pow(0.1, I.dt)); }
    for (const _ of I.taps) seq = seq.map(() => (Math.random() * 4) | 0);

    const R = COLS * 0.3, topY = 4, botY = ROWS - 4, span = botY - topY;
    for (let k = 0; k < RUNGS; k++) {
      const f = k / (RUNGS - 1);
      const y = topY + f * span;
      const ph = S.rot + f * 7.5;                             // twist down the length
      const x1 = CX + Math.cos(ph) * R / A * 0.5, z1 = Math.sin(ph);
      const x2 = CX + Math.cos(ph + Math.PI) * R / A * 0.5, z2 = Math.sin(ph + Math.PI);
      const yy = y + S.tilt * (x1 - CX);
      // base-pair rung (drawn back-to-front)
      const b = seq[k], comp = b ^ 1;                          // A<->T, G<->C
      const steps = 11;
      for (let s = 1; s < steps; s++) {
        const t = s / steps, xr = mix(x1, x2, t), zr = mix(z1, z2, t);
        const col = t < 0.5 ? BASES[b] : BASES[comp];
        const sh = 0.6 + 0.4 * (zr * 0.5 + 0.5);
        g.set(xr, y + S.tilt * (xr - CX), zr > 0.1 ? '=' : '-', col[0] * sh, col[1] * sh, col[2] * sh, zr);
      }
      // the two sugar-phosphate backbones (drawn on top of nearer side)
      const s1 = 0.5 + 0.5 * z1, s2 = 0.5 + 0.5 * z2;
      g.set(x1, y + S.tilt * (x1 - CX), '@', 215 * s1 + 55, 220 * s1 + 55, 235 * s1 + 60, z1 + 2);
      g.set(x2, y + S.tilt * (x2 - CX), '@', 215 * s2 + 55, 220 * s2 + 55, 235 * s2 + 60, z2 + 2);
    }
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 1, frame, weight: 'bold', hint: 'drag to spin · tap to resequence',
    bloom: { strength: 1.0, knee: 0.4, weights: [0.6, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 } };
})());
