/* "Puzzle Cube" — a 3×3×3 colour cube turning in space, its stickers shaded by the light.
   Drag to rotate it; tap to scramble the colours. */
ASCII.register('puzzle-cube', (() => {
  const { rng, clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 84, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, SC = Math.min(CX * A, CY) * 0.44;
  const r = rng(3);
  const FACE = [
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], c: [235, 40, 45] },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], c: [255, 140, 20] },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], c: [40, 120, 235] },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], c: [20, 200, 90] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], c: [245, 245, 245] },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], c: [250, 220, 0] },
  ];
  const PAL = FACE.map((f) => f.c);
  const L = [0.42, -0.5, 0.76];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.ry ??= 0.7; S.rx ??= 0.55; S.vy ??= 0.4; S.vx ??= 0.18;
    S.cols ??= FACE.map((f) => Array.from({ length: 9 }, () => f.c));
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.cols = FACE.map(() => Array.from({ length: 9 }, () => PAL[(r() * 6) | 0]));
    if (I.down && I.over) { S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); S.vx = clamp(I.dy * 0.012, -2.5, 2.5); }
    else { S.vy += (0.4 - S.vy) * 0.02; S.vx += (0.18 - S.vx) * 0.02; }
    S.ry += S.vy * dt; S.rx += S.vx * dt;
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);
    const rot = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; };

    FACE.forEach((f, fi) => {
      const [rnx, rny, rnz] = rot(...f.n);
      if (rnz < 0.02) return;                               // backface cull
      const diff = clamp(rnx * L[0] + rny * L[1] + rnz * L[2]) * 0.72 + 0.32;
      for (let u = -1; u <= 1.0001; u += 0.045) for (let v = -1; v <= 1.0001; v += 0.045) {
        const cu = (u + 1) / 2 * 3, cv = (v + 1) / 2 * 3, fu = cu - (cu | 0), fv = cv - (cv | 0);
        const gap = fu < 0.09 || fu > 0.91 || fv < 0.09 || fv > 0.91 || Math.abs(u) > 0.985 || Math.abs(v) > 0.985;
        const px = f.n[0] + f.u[0] * u + f.v[0] * v, py = f.n[1] + f.u[1] * u + f.v[1] * v, pz = f.n[2] + f.u[2] * u + f.v[2] * v;
        const [rx, ry, rz] = rot(px, py, pz);
        const cell = Math.min(2, cu | 0) * 3 + Math.min(2, cv | 0);
        const col = gap ? [10, 10, 12] : S.cols[fi][cell];
        const vv = gap ? diff * 0.5 : diff;
        g.set(CX + rx * SC / A, CY - ry * SC, ramp(0.45 + vv * 0.5), col[0] * vv, col[1] * vv, col[2] * vv, rz);
      }
    });
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to rotate · tap to scramble',
    bloom: { strength: 1.0, knee: 0.45, weights: [0.5, 0.75, 0.6, 0.4], exposure: 1.0, spread: 1.1 },
  };
})());
