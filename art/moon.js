/* "Moon" — the cratered Moon hanging in a field of stars, its dark maria, bright
   highlands and crater rims catching a low sun along the terminator.
   Drag to turn it; tap to step it through its phases. */
ASCII.register('moon', (() => {
  const { rng, clamp, mix, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 80, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, RR = Math.min(CY, CX * A) * 0.82;
  const r = rng(17);
  const CRAT = Array.from({ length: 16 }, () => ({ lon: (r() - 0.5) * 6.28, lat: (r() - 0.5) * 2.6, r: 0.08 + r() * 0.34, d: 0.4 + r() * 0.4 }));

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.rot ??= 0; S.vel ??= 0.05; S.tilt ??= 0; S.phase ??= 0.9;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.phase = (S.phase + 0.7);
    if (I.down && I.over) { S.vel = clamp(-I.dx * 0.02, -2, 2); S.tilt = clamp(S.tilt + I.dy * 0.01, -1, 1); }
    else S.vel = mix(S.vel, 0.05, 0.03);
    S.rot += S.vel * dt;
    const cr = Math.cos(S.rot), sr = Math.sin(S.rot), ct = Math.cos(S.tilt), st = Math.sin(S.tilt);
    const LX = Math.cos(S.phase), LZ = Math.sin(S.phase), LY = -0.18;   // sun dir sets the phase

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if ((x * 17 + y * 31) % 47 === 0) { const tw = 0.4 + 0.6 * Math.sin(t * 2 + x * 0.3 + y); g.setI(y * COLS + x, ASCII.gi('·'), 110 * tw, 115 * tw, 140 * tw); }
    }
    for (let y = 0; y < ROWS; y++) {
      const ny = (y - CY) / RR;
      for (let x = 0; x < COLS; x++) {
        const nx = (x - CX) * A / RR, r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const vy = ny * ct - nz * st, vz = ny * st + nz * ct, vx = nx;
        const wx = vx * cr + vz * sr, wz = -vx * sr + vz * cr, wy = vy;
        const lat = Math.asin(clamp(wy, -1, 1)), lon = Math.atan2(wx, wz);
        // surface albedo: maria (dark) via low-freq noise over bright highlands
        let alb = 0.72 + (fbm(lon * 1.2 + 3, lat * 1.4, 4) - 0.5) * 0.3;
        const maria = fbm(lon * 0.8 + 1, lat * 0.9 + 5, 3);
        if (maria < 0.43) alb *= 0.6;
        let rim = 0;
        for (const c of CRAT) {
          const d = Math.hypot((lon - c.lon) * Math.cos(lat), lat - c.lat);
          if (d < c.r) { alb *= c.d; if (d > c.r * 0.78) rim = 1; }  // dark floor, bright rim
        }
        const diff = clamp(nx * LX + ny * LY + nz * LZ);
        let l = alb * (0.1 + diff * 1.42) + rim * diff * 0.7;
        const v = clamp(l);
        const tone = 1 + rim * 0.12;
        g.setI(y * COLS + x, ramp(0.3 + v * 0.65), 226 * v * tone, 229 * v * tone, 246 * v, 0);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to turn the Moon · tap to change its phase',
    bloom: { strength: 1.0, knee: 0.45, weights: [0.5, 0.7, 0.6, 0.4], exposure: 1.0, spread: 1.1 },
  };
})());
