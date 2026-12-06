/* "Spirograph" — the looping roulette curves a pen traces through a gear rolling inside a ring,
   drawn in a glowing rainbow and morphing from one gear ratio to the next. Move to change the pen
   reach; tap for a new ratio. */
ASCII.register('spirograph', (() => {
  const { clamp, mix, smooth } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 90, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, FIT = Math.min(CX * A, CY) * 0.9;
  const GEARS = [[5, 3, 2.1], [7, 4, 3], [7, 3, 4], [11, 6, 5], [8, 5, 3], [13, 7, 5], [9, 4, 3.4], [11, 4, 5]];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.g ??= 0; S.pen ??= 1;
    for (const _ of I.taps) S.g = (S.g + 1) % GEARS.length;
    S.pen += ((I.over ? 0.5 + I.ny * 1.0 : 1) - S.pen) * 0.05;
    const prog = t * 0.08, i0 = Math.floor(prog) % GEARS.length;
    // slowly morph from the tapped gear toward the auto-cycling one
    const g0 = GEARS[S.g], g1 = GEARS[(S.g + 1) % GEARS.length], mk = smooth(0, 1, (Math.sin(t * 0.12) * 0.5 + 0.5));
    const R = mix(g0[0], g1[0], mk), rr = mix(g0[1], g1[1], mk), d = mix(g0[2], g1[2], mk) * S.pen;
    const diff = R - rr, ratio = diff / rr, spin = t * 0.25;
    const norm = FIT / (diff + Math.abs(d) + 0.001);
    const period = Math.PI * 2 * rr, M = 1700;
    for (let i = 0; i < M; i++) {
      const th = i / M * period;
      const x = diff * Math.cos(th) + d * Math.cos(ratio * th);
      const y = diff * Math.sin(th) - d * Math.sin(ratio * th);
      const cs = Math.cos(spin), sn = Math.sin(spin);
      const rx = (x * cs - y * sn) * norm, ry = (x * sn + y * cs) * norm;
      const sx = CX + rx / A, sy = CY - ry;
      if (sx < 0 || sx >= COLS || sy < 0 || sy >= ROWS) continue;
      const hue = th / period * 4 + t * 0.5;
      const v = 0.85;
      const Rc = (0.5 + 0.5 * Math.sin(hue)) * 255, Gc = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, Bc = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
      g.set(sx, sy, ramp(0.5 + v * 0.5), Rc, Gc, Bc, 0);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'move to change the pen reach · tap for a new ratio',
    bloom: { strength: 1.45, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.7], exposure: 1.15, spread: 1.4 },
  };
})());
