/* "Heart" — a glossy 3D heart beating in the dark, turning slowly, lit from the side.
   Drag to rotate it; tap to make it skip a beat. */
ASCII.register('heart', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 84, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, SC = Math.min(CX * A, CY) * 0.5;
  const L = [0.45, -0.55, 0.7];
  // 2D heart implicit (point down): inside where F<0
  const F = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y; };
  const thick = (x, y) => { const f = F(x, y); return f < 0 ? Math.pow(-f, 0.34) : -1; };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.ry ??= 0.3; S.vy ??= 0.45; S.rx ??= -0.15; S.beat ??= 0; S.bt ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.beat = 1;
    // auto double-thump heartbeat
    S.bt += dt; if (S.bt > 1.1) { S.bt = 0; S.beat = 1; }
    S.beat = Math.max(0, S.beat - dt * 2.2);
    const pulse = 1 + S.beat * 0.12 + Math.sin(S.bt * 20) * S.beat * 0.04;
    if (I.down && I.over) S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); else S.vy += (0.45 - S.vy) * 0.02;
    S.ry += S.vy * dt;
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);
    const rot = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; };
    const e = 0.04, bulge = 0.9 * pulse;

    for (let yy = -1.3; yy <= 1.45; yy += 0.03) for (let xx = -1.4; xx <= 1.4; xx += 0.03) {
      // heart is drawn point-up: flip y
      const x = xx, y = -yy;
      const th = thick(x, y); if (th < 0) continue;
      const zc = th * bulge;
      // surface normal from the thickness gradient (front face)
      const tx = thick(x + e, y), ty = thick(x - e, y), uy = thick(x, y + e), dy2 = thick(x, y - e);
      const dzx = ((tx < 0 ? 0 : tx) - (ty < 0 ? 0 : ty)) / (2 * e) * bulge;
      const dzy = ((uy < 0 ? 0 : uy) - (dy2 < 0 ? 0 : dy2)) / (2 * e) * bulge;
      let nx = -dzx, ny = dzy, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const P = [x * pulse, yy * pulse, zc];
      const [rx, ry, rz] = rot(P[0], P[1], P[2]);
      const [rnx, rny, rnz] = rot(nx, ny, nz);
      const diff = clamp(rnx * L[0] + rny * L[1] + rnz * L[2]);
      const spec = Math.pow(diff, 10);
      const v = 0.18 + diff * 0.95 + spec * 0.9;
      g.set(CX + rx * SC / A, CY - ry * SC, ramp(0.35 + v * 0.55), mix(120, 255, clamp(v)) , mix(10, 90, clamp(v)) * 1 + spec * 180, mix(24, 70, clamp(v)) + spec * 180, rz);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to rotate · tap to make it beat',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.65, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.3 },
  };
})());
