/* "Nebula" — great clouds of glowing gas and dust, bright young stars burning inside,
   dark lanes threading through. Comes in several colourways.
   Move the pointer to stir the gas; tap to shift the colourway. */
ASCII.register('nebula', (() => {
  const { rng, clamp, mix, fbm, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 172, ROWS = 82, A = 0.5;
  const r = rng(2025);
  // palettes: [low, mid, high] rgb stops
  const PAL = [
    { name: 'EMISSION', c: [[30, 6, 40], [150, 30, 90], [255, 150, 200]] },
    { name: 'REFLECTION', c: [[6, 16, 44], [30, 90, 170], [150, 220, 255]] },
    { name: 'ORION', c: [[10, 30, 34], [40, 150, 140], [230, 120, 200]] },
    { name: 'EMBER', c: [[36, 10, 4], [180, 70, 20], [255, 220, 120]] },
    { name: 'VEIL', c: [[14, 8, 34], [60, 140, 90], [200, 160, 255]] },
  ];
  const STARS = Array.from({ length: 90 }, () => ({ x: r() * COLS, y: r() * ROWS, b: 0.4 + r() * 0.6, big: r() < 0.14 }));

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.idx ??= 0; S.ox ??= 0; S.oy ??= 0;
    for (const _ of I.taps) S.idx = (S.idx + 1) % PAL.length;
    if (I.over) { S.ox = mix(S.ox, (I.nx - 0.5) * 8, 0.1); S.oy = mix(S.oy, (I.ny - 0.5) * 8, 0.1); }
    const P = PAL[S.idx].c;
    const lerp3 = (v) => { v = clamp(v); const a = v < 0.5 ? P[0] : P[1], b = v < 0.5 ? P[1] : P[2], f = v < 0.5 ? v * 2 : (v - 0.5) * 2; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; };

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const u = x * 0.03 + S.ox, w = y * 0.055 + S.oy;
      let d = fbm(u + t * 0.03, w - t * 0.02, 5);
      const dust = fbm(u * 1.7 - 3, w * 1.7 + 5, 3);       // dark lanes
      d *= clamp(0.35 + dust, 0, 1.2);
      d = clamp((d - 0.28) / 0.6);
      const glow = clamp((d - 0.7) / 0.3);                  // bright inner cores
      if (d < 0.04) continue;
      let [cr, cg, cb] = lerp3(d);
      cr += glow * 90; cg += glow * 90; cb += glow * 90;
      g.setI(y * COLS + x, ramp(0.15 + d * 0.6), cr * (0.5 + d * 0.6), cg * (0.5 + d * 0.6), cb * (0.5 + d * 0.6));
    }
    // stars on top: embedded bright ones + a few with cross flare
    for (const s of STARS) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.5 + s.x + s.y) * s.b;
      const v = s.b * (0.6 + tw * 0.6);
      g.set(s.x, s.y, s.big ? '✦' : '·', 230 * v + 25, 235 * v + 25, 255 * v + 25, 6);
      if (s.big) { g.set(s.x - 1, s.y, '-', 120 * v, 125 * v, 150 * v, 5); g.set(s.x + 1, s.y, '-', 120 * v, 125 * v, 150 * v, 5); }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to stir the gas · tap to change the colourway',
    bloom: { strength: 1.4, knee: 0.35, weights: [0.7, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.35 },
  };
})());
