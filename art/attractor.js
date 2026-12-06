/* "Attractor" — a point chases the equations of a strange attractor, never repeating, tracing out
   the ghostly shells of Lorenz, Thomas, Halvorsen and Aizawa. Drag to rotate the view; tap to
   switch systems. */
ASCII.register('attractor', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 128, ROWS = 92, A = 0.5, MAX = 2400;
  const CX = COLS / 2, CY = ROWS / 2;
  const SYS = [
    { name: 'lorenz', dt: 0.006, steps: 9, sc: 1.25, cx: 0, cy: 0, cz: 25, seed: [0.1, 0, 0],
      f: (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - 2.6667 * z] },
    { name: 'thomas', dt: 0.05, steps: 7, sc: 8.5, cx: 0, cy: 0, cz: 0, seed: [1.1, 1.1, -0.6],
      f: (x, y, z) => [Math.sin(y) - 0.208 * x, Math.sin(z) - 0.208 * y, Math.sin(x) - 0.208 * z] },
    { name: 'halvorsen', dt: 0.005, steps: 9, sc: 3.4, cx: -2, cy: -2, cz: -2, seed: [-5, 0, 0],
      f: (x, y, z) => [-1.89 * x - 4 * y - 4 * z - y * y, -1.89 * y - 4 * z - 4 * x - z * z, -1.89 * z - 4 * x - 4 * y - x * x] },
    { name: 'aizawa', dt: 0.01, steps: 8, sc: 22, cx: 0, cy: 0, cz: 0.6, seed: [0.1, 0, 0],
      f: (x, y, z) => { const a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, ff = 0.1;
        return [(z - b) * x - d * y, d * x + (z - b) * y, c + a * z - z * z * z / 3 - (x * x + y * y) * (1 + e * z) + ff * z * x * x * x]; } },
  ];

  function reset(S, si) {
    const s = SYS[si]; S.x = s.seed[0]; S.y = s.seed[1]; S.z = s.seed[2];
    S.pts = new Float32Array(MAX * 3); S.head = 0; S.count = 0;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.sys == null) { S.sys = 0; S.ry = 0.6; S.rx = 0.3; S.vy = 0.35; reset(S, 0); }
    for (const _ of I.taps) { S.sys = (S.sys + 1) % SYS.length; reset(S, S.sys); }
    const sys = SYS[S.sys], dt = Math.min(I.dt, 0.05);
    if (I.down && I.over) { S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); S.rx = clamp(S.rx + I.dy * 0.01, -1.3, 1.3); }
    else S.vy += (0.35 - S.vy) * 0.02;
    S.ry += S.vy * dt;
    // integrate
    for (let s = 0; s < sys.steps; s++) {
      const [dx, dy, dz] = sys.f(S.x, S.y, S.z);
      S.x += dx * sys.dt; S.y += dy * sys.dt; S.z += dz * sys.dt;
      const h = S.head * 3; S.pts[h] = S.x; S.pts[h + 1] = S.y; S.pts[h + 2] = S.z;
      S.head = (S.head + 1) % MAX; if (S.count < MAX) S.count++;
    }
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);
    const P = S.pts, cnt = S.count;
    for (let k = 0; k < cnt; k++) {
      const age = (k) / cnt;                                   // 0 oldest .. 1 newest in draw order
      const idx = ((S.head - cnt + k + MAX * 2) % MAX) * 3;
      const x = (P[idx] - sys.cx) * sys.sc, y = (P[idx + 1] - sys.cy) * sys.sc, z = (P[idx + 2] - sys.cz) * sys.sc;
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const sxp = CX + x1 / A, syp = CY - y1;
      if (sxp < 0 || sxp >= COLS || syp < 0 || syp >= ROWS) continue;
      const depth = clamp((z2 + 40) / 80);
      const v = 0.3 + age * 0.9 + depth * 0.3;
      const h = age * 2.5 + S.sys * 1.4 + 0.5;
      const R = (0.5 + 0.5 * Math.sin(h)) * 255, G = (0.5 + 0.5 * Math.sin(h + 2.1)) * 255, B = (0.5 + 0.5 * Math.sin(h + 4.2)) * 255;
      g.set(sxp, syp, ramp(0.25 + v * 0.6), R * v, G * v, B * v, z2);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 8, sim: true, frame, weight: 'bold',
    hint: 'drag to rotate · tap to switch systems',
    bloom: { strength: 1.35, knee: 0.32, weights: [0.65, 0.95, 0.85, 0.65], exposure: 1.12, spread: 1.3 },
  };
})());
