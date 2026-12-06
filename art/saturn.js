/* "Saturn" — the ringed planet, banded gold atmosphere, rings tilted across it with
   the Cassini gap, the planet's shadow thrown over the rings and a couple of moons.
   Drag to tilt and spin it; tap to send a moon around. */
ASCII.register('saturn', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 176, ROWS = 84, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, RP = 14, RI = RP * 1.3, RO = RP * 2.32;
  const r = rng(6);
  const LX = -0.82, LY = -0.12, LZ = 0.56;                // sun from upper-left-front
  const band = (rr) => {                                  // ring brightness vs radius (Cassini gap + bands)
    const f = (rr - RI) / (RO - RI);
    if (f < 0 || f > 1) return 0;
    let b = 0.55 + 0.4 * Math.sin(f * 34) * Math.sin(f * 11 + 1);
    if (Math.abs(f - 0.62) < 0.05) b *= 0.15;            // Cassini division
    return clamp(b * (1 - f * 0.35));
  };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.til ??= 0.42; S.rot ??= 0; S.vel ??= 0.12; S.moons ??= [{ a: 0, rr: RO + 7, sp: 0.6 }, { a: 2, rr: RO + 14, sp: 0.4 }];
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.moons.push({ a: r() * 6.28, rr: RO + 5 + r() * 16, sp: 0.3 + r() * 0.5 });
    if (S.moons.length > 6) S.moons.shift();
    if (I.down && I.over) { S.til = clamp(S.til + I.dy * 0.012, 0.08, 1.2); S.vel = clamp(-I.dx * 0.02, -2, 2); }
    else S.vel = mix(S.vel, 0.12, 0.03);
    S.rot += S.vel * dt;
    const sT = Math.sin(S.til), cT = Math.cos(S.til);

    // stars
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
      if ((x * 19 + y * 7) % 59 === 0) { const tw = 0.4 + 0.6 * Math.sin(t * 2 + x + y); g.setI(y * COLS + x, ASCII.gi('·'), 110 * tw, 115 * tw, 140 * tw); }

    const drawRings = (frontHalf) => {
      for (let rr = RI; rr <= RO; rr += 0.55) {
        const b0 = band(rr); if (b0 < 0.03) continue;
        for (let p = 0; p < 6.2832; p += 0.6 / (rr * 0.25)) {
          const ex = Math.cos(p) * rr, ez = Math.sin(p) * rr;
          const depth = ez * cT;                           // >0 = toward viewer (front of planet)
          if ((depth > 0) !== frontHalf) continue;
          const sx = CX + ex / A, sy = CY - ez * sT;
          // planet shadow: points behind the planet from the sun (anti-sun side, within its width)
          const shadow = (ex > 2 && Math.abs(ez) < RP * 1.05) ? 0.26 : 1;
          const b = b0 * shadow;
          const r0 = 220, g0 = 196, bl = 150;
          g.set(sx, sy, ramp(0.3 + b * 0.6), r0 * b, g0 * b, bl * b, frontHalf ? 3 : 0);
        }
      }
    };
    drawRings(false);                                      // back rings (behind planet)

    // planet: banded sphere
    const cr = Math.cos(S.rot), sr = Math.sin(S.rot);
    for (let y = CY - RP - 1; y <= CY + RP + 1; y++) for (let x = CX - RP / A - 2; x <= CX + RP / A + 2; x++) {
      const nx = (x - CX) * A / RP, ny = (y - CY) / RP, r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2);
      const lat = ny;                                       // view-latitude for banding
      const drift = cr * 0 + S.rot;
      let bnd = 0.5 + 0.28 * Math.sin(lat * 7 + Math.sin(lat * 3) * 1.5 + drift * 0.6) + 0.1 * Math.sin(lat * 19 + drift);
      const diff = clamp(nx * LX + ny * LY + nz * LZ);
      const col = [mix(170, 250, bnd), mix(132, 216, bnd), mix(72, 150, bnd)];
      let l = 0.15 + diff * 1.4;
      if (Math.abs(ny) < 0.06) l *= 0.62;                  // thin ring-shadow line near the equator
      const v = clamp(l);
      g.set(x, y, ramp(0.4 + v * 0.55), col[0] * v, col[1] * v, col[2] * v, 1);
    }
    drawRings(true);                                        // front rings (over planet)

    // moons
    for (const m of S.moons) {
      m.a += m.sp * dt;
      const ex = Math.cos(m.a) * m.rr, ez = Math.sin(m.a) * m.rr;
      const sx = CX + ex / A, sy = CY - ez * sT;
      const diff = clamp(0.3 + Math.cos(m.a) * 0.4);
      g.set(sx, sy, '●', 210 * diff + 20, 205 * diff + 20, 220 * diff + 25, ez * cT > 0 ? 4 : 0);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'drag to tilt and spin · tap to add a moon',
    bloom: { strength: 1.1, knee: 0.42, weights: [0.6, 0.85, 0.75, 0.55], exposure: 1.05, spread: 1.2 },
  };
})());
