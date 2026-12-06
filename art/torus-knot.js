/* "Torus Knot" — a glowing tube wound into a (p,q) torus knot, turning in space,
   shaded along its length. Drag to spin it; tap to re-tie it as a different knot. */
ASCII.register('torus-knot', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 86, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, SC = Math.min(CX * A, CY) * 0.3;
  const KNOTS = [[2, 3], [3, 2], [2, 5], [3, 4], [5, 2], [3, 5]];
  const L = [0.38, -0.5, 0.78];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.ry ??= 0.4; S.rx ??= 0.4; S.vy ??= 0.5; S.vx ??= 0.15; S.k ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.k = (S.k + 1) % KNOTS.length;
    if (I.down && I.over) { S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); S.vx = clamp(I.dy * 0.012, -2.5, 2.5); }
    else { S.vy += (0.5 - S.vy) * 0.02; S.vx += (0.15 - S.vx) * 0.02; }
    S.ry += S.vy * dt; S.rx += S.vx * dt;
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);
    const rot = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; };
    const [P, Q] = KNOTS[S.k], tr = 0.34;
    const C = (tt) => { const r = 2 + Math.cos(Q * tt); return [r * Math.cos(P * tt), r * Math.sin(P * tt), -Math.sin(Q * tt)]; };

    // draw the knot as a glowing rope: a bright centerline with a soft tube around it,
    // depth-shaded so the near strands pass clearly over the far ones
    const steps = 760;
    for (let i = 0; i < steps; i++) {
      const tt = i / steps * 6.2832;
      const [rx, ry, rz] = rot(...C(tt));
      const sx = CX + rx * SC / A, sy = CY - ry * SC;
      const depth = clamp((rz + 3.6) / 7.2);               // 0 far … 1 near
      const v = 0.45 + depth * 0.85;
      const CR = (0.5 + 0.5 * Math.sin(tt + 0.3)) * 255, CG = (0.5 + 0.5 * Math.sin(tt + 2.4)) * 255, CB = (0.5 + 0.5 * Math.sin(tt + 4.5)) * 255;
      g.set(sx, sy, ramp(0.5 + v * 0.5), CR * v, CG * v, CB * v, rz + 0.5);
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(sx + ox, sy + oy, ramp(0.3 + v * 0.3), CR * v * 0.45, CG * v * 0.45, CB * v * 0.45, rz);  // soft glow / thickness
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to spin · tap to change the knot',
    bloom: { strength: 1.3, knee: 0.35, weights: [0.65, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.3 },
  };
})());
