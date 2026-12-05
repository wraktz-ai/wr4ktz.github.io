/* "Wireframe" — rotating Platonic solids drawn as glowing edges, shaded by depth.
   Drag to rotate it by hand (with momentum); tap to morph to the next solid. */
ASCII.register('wireframe', (() => {
  const { clamp, mix } = ASCII.util;
  const COLS = 110, ROWS = 72, A = 0.5, LOOP = 1e9;
  const CX = COLS / 2, CY = ROWS / 2, K = ROWS * 0.34;
  const P = (1 + Math.sqrt(5)) / 2;

  function mk(verts) {
    // connect every pair at the minimum vertex distance → the solid's edges
    let min = 1e9;
    for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]);
      if (d < min) min = d;
    }
    const edges = [];
    for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]);
      if (d < min * 1.08) edges.push([i, j]);
    }
    // normalize scale
    const s = 1 / Math.hypot(verts[0][0], verts[0][1], verts[0][2]);
    return { v: verts.map((p) => [p[0] * s, p[1] * s, p[2] * s]), e: edges };
  }
  const SHAPES = [
    mk([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]),         // cube
    mk([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]),                                        // octahedron
    mk([[0, 1, P], [0, 1, -P], [0, -1, P], [0, -1, -P], [1, P, 0], [1, -P, 0], [-1, P, 0], [-1, -P, 0], [P, 0, 1], [P, 0, -1], [-P, 0, 1], [-P, 0, -1]]), // icosahedron
  ];
  const COLORS = [[120, 200, 255], [255, 160, 90], [180, 120, 255]];

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.ax ??= 0.5; S.ay ??= 0.4; S.vx ??= 0.5; S.vy ??= 0.3; S.idx ??= 0;
    if (I.down) { const wy = I.dx * 0.03, wx = I.dy * 0.03; S.ay += wy; S.ax += wx; S.vy = wy / Math.max(I.dt, 0.001); S.vx = wx / Math.max(I.dt, 0.001); }
    else { S.ay += S.vy * I.dt; S.ax += S.vx * I.dt; S.vx = mix(S.vx, 0.5, 1 - Math.pow(0.3, I.dt)); S.vy = mix(S.vy, 0.3, 1 - Math.pow(0.3, I.dt)); }
    for (const _ of I.taps) S.idx = (S.idx + 1) % SHAPES.length;
    const sh = SHAPES[S.idx], col = COLORS[S.idx];
    const ca = Math.cos(S.ax), sa = Math.sin(S.ax), cb = Math.cos(S.ay), sb = Math.sin(S.ay);
    const proj = sh.v.map(([x, y, z]) => {
      let y1 = y * ca - z * sa, z1 = y * sa + z * ca;
      let x2 = x * cb + z1 * sb, z2 = -x * sb + z1 * cb;
      const d = 3.4, oz = 1 / (1 + z2 / d);
      return [CX + x2 * K * oz / A, CY + y1 * K * oz, z2];
    });
    const line = (x0, y0, x1, y1, za, zb) => {
      const n = Math.max(2, Math.round(Math.hypot((x1 - x0) * A, y1 - y0)));
      for (let k = 0; k <= n; k++) {
        const f = k / n, z = mix(za, zb, f), sh2 = clamp(0.4 + (z + 1) * 0.35);
        g.set(mix(x0, x1, f), mix(y0, y1, f), z > 0.3 ? '#' : '+', col[0] * sh2, col[1] * sh2, col[2] * sh2, z);
      }
    };
    for (const [i, j] of sh.e) line(proj[i][0], proj[i][1], proj[j][0], proj[j][1], proj[i][2], proj[j][2]);
    for (const p of proj) g.set(p[0], p[1], '@', 255, 255, 255, p[2] + 1);   // vertices
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 0, frame, weight: 'bold', hint: 'drag to rotate · tap to change the solid',
    bloom: { strength: 1.2, knee: 0.35, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.05, spread: 1.2 } };
})());
