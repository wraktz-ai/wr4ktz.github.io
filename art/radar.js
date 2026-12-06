/* "Radar" — a phosphor radar scope: range rings, bearing ticks and a sweep that
   lights up contacts as it passes and lets them fade.
   Tap anywhere on the scope to drop a new contact. */
ASCII.register('radar', (() => {
  const { rng, clamp } = ASCII.util;
  const COLS = 128, ROWS = 84, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, R = Math.min(CY, CX * A) * 0.92;
  const r = rng(44);
  const G = (v) => [30 * v + 10, 200 * v + 20, 90 * v + 15];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.blips ??= Array.from({ length: 6 }, () => ({ a: r() * 6.28, d: 0.2 + r() * 0.75, lit: 0, kind: r() < 0.3 })); S.ang ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) { const dx = (tp.x - CX) * A, dy = tp.y - CY, d = Math.hypot(dx, dy) / R; if (d <= 1) S.blips.push({ a: Math.atan2(dy, dx), d, lit: 1, kind: r() < 0.3 }); }
    if (S.blips.length > 16) S.blips.shift();
    S.ang += dt * 1.9;
    const sweep = S.ang % 6.2832;

    // scope face: rings + cross + bearing ticks
    for (let a = 0; a < 6.2832; a += 0.01) for (let ri = 0.25; ri <= 1.001; ri += 0.25) { const v = ri > 0.99 ? 0.5 : 0.32; g.set(CX + Math.cos(a) * R * ri / A, CY + Math.sin(a) * R * ri, ri > 0.99 ? '○' : '·', ...G(v), 1); }
    for (let d = -R; d <= R; d++) { g.set(CX + d / A, CY, '·', ...G(0.26), 1); g.set(CX, CY + d, '·', ...G(0.26), 1); }
    for (let a = 0; a < 6.2832; a += Math.PI / 12) { const bt = (a % (Math.PI / 2)) < 0.01 ? '+' : '·'; g.set(CX + Math.cos(a) * R / A, CY + Math.sin(a) * R, bt, ...G(0.65), 2); }

    // sweep beam with a fading trailing wedge
    for (let rr = 0; rr <= R; rr += 0.5) {
      for (let dA = 0; dA < 1.1; dA += 0.03) {
        const a = sweep - dA, v = (1 - dA / 1.1) * (0.5 + rr / R * 0.5);
        if (v < 0.04) continue;
        g.set(CX + Math.cos(a) * rr / A, CY + Math.sin(a) * rr, dA < 0.04 ? '█' : '·', 40 * v + 10, 255 * v, 120 * v, 3);
      }
    }
    // contacts: light up as the sweep passes, then fade
    for (const b of S.blips) {
      let da = ((sweep - b.a) % 6.2832 + 6.2832) % 6.2832;
      if (da < 0.12) b.lit = 1;
      b.lit = Math.max(0, b.lit - dt * 0.55);
      if (b.lit < 0.04) continue;
      const x = CX + Math.cos(b.a) * b.d * R / A, y = CY + Math.sin(b.a) * b.d * R;
      g.set(x, y, b.kind ? '◆' : '●', 120 * b.lit + 20, 255 * b.lit, 150 * b.lit + 20, 6);
      if (b.lit > 0.5) { const lbl = `${(b.d * 40 | 0)}km`; for (let i = 0; i < lbl.length; i++) g.set(x + 2 + i, y, lbl[i], 40, 200 * b.lit, 90, 6); }
    }
    g.set(CX, CY, '✦', 120, 255, 150, 7);
  }

  return {
    cols: COLS, rows: ROWS, loop: 6.2832 / 1.9, still: 1.2, sim: true, frame, weight: 'bold',
    hint: 'tap the scope to drop a contact',
    bloom: { strength: 1.3, knee: 0.33, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.1, spread: 1.3 },
  };
})());
