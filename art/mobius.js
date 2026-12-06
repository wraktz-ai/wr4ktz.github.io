/* "Möbius" — a Möbius strip turning in space, shaded across its single twisting surface,
   a bright spark running endlessly along its one edge. Drag to rotate it; tap to send a spark. */
ASCII.register('mobius', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 122, ROWS = 84, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, SC = Math.min(CX * A, CY) * 0.5;
  const L = [0.4, -0.5, 0.76], R0 = 1.4, W = 0.55;
  const pt = (u, v) => { const c = Math.cos(u), s = Math.sin(u), h = Math.cos(u / 2), k = Math.sin(u / 2), rr = R0 + v * W * h; return [rr * c, v * W * k, rr * s]; };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.ry ??= 0.5; S.rx ??= 0.4; S.vy ??= 0.45; S.spark ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.spark = 1;
    if (I.down && I.over) { S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); S.rx = clamp(S.rx + I.dy * 0.01, -1.2, 1.2); }
    else S.vy += (0.45 - S.vy) * 0.02;
    S.ry += S.vy * dt;
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);
    const rot = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; };
    const e = 0.02, sparkU = (t * 1.6) % (4 * Math.PI);     // spark runs the full 4π loop of the edge

    for (let i = 0; i < 300; i++) {
      const u = i / 300 * 4 * Math.PI;                       // 0..4π to cover the one-sided surface
      for (let jv = -1; jv <= 1.0001; jv += 0.12) {
        const p = pt(u, jv);
        // normal via partial derivatives
        const pu = pt(u + e, jv), pv = pt(u, jv + e);
        const au = [pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]], av = [pv[0] - p[0], pv[1] - p[1], pv[2] - p[2]];
        let nx = au[1] * av[2] - au[2] * av[1], ny = au[2] * av[0] - au[0] * av[2], nz = au[0] * av[1] - au[1] * av[0];
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const [rx, ry, rz] = rot(p[0], p[1], p[2]);
        const [rnx, rny, rnz] = rot(nx, ny, nz);
        const diff = Math.abs(rnx * L[0] + rny * L[1] + rnz * L[2]);   // two-sided shading
        const hue = u * 0.5;
        let CR = (0.5 + 0.5 * Math.sin(hue)) * 255, CG = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, CB = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
        let v = 0.16 + diff * 1.0 + Math.pow(diff, 8) * 0.6;
        // spark on the edge (|jv|≈1)
        if (Math.abs(jv) > 0.86) { const du = Math.min(Math.abs(u - sparkU), Math.abs(u - sparkU + 4 * Math.PI), Math.abs(u - sparkU - 4 * Math.PI)); const sp = clamp(1 - du / 0.5) * S.spark + clamp(1 - du / 0.3); if (sp > 0.05) { CR = mix(CR, 255, sp); CG = mix(CG, 255, sp); CB = mix(CB, 255, sp); v += sp * 1.2; } }
        g.set(CX + rx * SC / A, CY - ry * SC, ramp(0.3 + v * 0.6), CR * v, CG * v, CB * v, rz);
      }
    }
    S.spark = Math.max(0, S.spark - dt * 0.3);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to rotate · tap to send a spark',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.65, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.3 },
  };
})());
