/* "Gem" — a faceted brilliant-cut gemstone turning under a light, facets catching the glare
   in bright sparkles. Drag to rotate it; tap to change the stone. */
ASCII.register('gem', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 86, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, SC = Math.min(CX * A, CY) * 0.62;
  const L = [0.35, -0.6, 0.72];
  const PAL = [[150, 220, 255], [255, 70, 90], [80, 230, 140], [200, 130, 255], [255, 210, 110]];
  const M = 9, faces = [];
  const girdle = [], table = [], apex = [0, -1.35, 0], tc = [0, 0.78, 0];
  for (let i = 0; i < M; i++) { const a = i / M * 6.2832; girdle.push([Math.cos(a), 0.05, Math.sin(a)]); table.push([Math.cos(a) * 0.5, 0.62, Math.sin(a) * 0.5]); }
  for (let i = 0; i < M; i++) { const j = (i + 1) % M;
    faces.push([tc, table[i], table[j]]);                   // table top
    faces.push([table[i], girdle[i], girdle[j], table[j]]); // crown
    faces.push([girdle[i], apex, girdle[j]]);               // pavilion
  }
  const norm = (f) => { const a = f[0], b = f[1], c = f[2]; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.ry ??= 0.5; S.rx ??= 0.35; S.vy ??= 0.5; S.idx ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.idx = (S.idx + 1) % PAL.length;
    if (I.down && I.over) { S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); S.rx = clamp(S.rx + I.dy * 0.01, -1.2, 1.2); }
    else S.vy += (0.5 - S.vy) * 0.02;
    S.ry += S.vy * dt;
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);
    const rot = (p) => { const x = p[0], y = p[1], z = p[2]; const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; };
    const C = PAL[S.idx];

    for (const f of faces) {
      const rn = rot(norm(f));
      if (rn[2] < 0.01) continue;                            // backface cull
      const diff = clamp(rn[0] * L[0] + rn[1] * L[1] + rn[2] * L[2]);
      const spec = Math.pow(diff, 14);
      const sparkle = spec > 0.3 ? (0.6 + 0.4 * Math.sin(t * 8 + f[0][0] * 9)) : 0;
      const v = 0.22 + diff * 0.8 + spec * 1.3 + sparkle * 0.8;
      const rv = f.map(rot);
      const v0 = rv[0];
      // rasterize the facet by barycentric fan over its triangles
      for (let k = 1; k < rv.length - 1; k++) {
        const v1 = rv[k], v2 = rv[k + 1];
        for (let a = 0; a <= 1.0001; a += 0.05) for (let b = 0; b <= 1 - a + 0.0001; b += 0.05) {
          const x = v0[0] + a * (v1[0] - v0[0]) + b * (v2[0] - v0[0]);
          const y = v0[1] + a * (v1[1] - v0[1]) + b * (v2[1] - v0[1]);
          const z = v0[2] + a * (v1[2] - v0[2]) + b * (v2[2] - v0[2]);
          g.set(CX + x * SC / A, CY - y * SC, ramp(0.4 + clamp(v) * 0.55), mix(C[0] * 0.5, 255, clamp(spec + sparkle * 0.5)) * clamp(v) + C[0] * diff * 0.5, C[1] * clamp(v) + spec * 180, C[2] * clamp(v) + spec * 180, z);
        }
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to rotate · tap to change the stone',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.75], exposure: 1.15, spread: 1.4 },
  };
})());
