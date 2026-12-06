/* "Earth" — the planet turning in space: oceans and continents, polar ice, drifting
   cloud, an atmospheric rim and city lights glittering across the night side.
   Drag to spin it; tap to clear or draw the clouds. */
ASCII.register('earth', (() => {
  const { clamp, mix, fbm, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 78, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2;
  const RR = Math.min(CY, CX * A) * 0.86;                // sphere radius in row-units
  const LX = -0.58, LY = -0.32, LZ = 0.75;              // sun direction (view space)

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.rot ??= 0; S.vel ??= 0.22; S.tilt ??= -0.35; S.clouds ??= 1;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.clouds = S.clouds ? 0 : 1;
    if (I.down && I.over) { S.vel = clamp(-I.dx * 0.02, -2.5, 2.5); S.tilt = clamp(S.tilt + I.dy * 0.01, -1.2, 1.2); }
    else S.vel = mix(S.vel, 0.22, 0.02);
    S.rot += S.vel * dt;
    const ct = Math.cos(S.tilt), st = Math.sin(S.tilt), cr = Math.cos(S.rot), sr = Math.sin(S.rot);

    // starfield
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if ((x * 13 + y * 29) % 53 === 0) { const tw = 0.4 + 0.6 * Math.sin(t * 2 + x + y); g.setI(y * COLS + x, ASCII.gi('·'), 120 * tw, 130 * tw, 150 * tw); }
    }

    for (let y = 0; y < ROWS; y++) {
      const ny = (y - CY) / RR;
      for (let x = 0; x < COLS; x++) {
        const nx = (x - CX) * A / RR;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1.35) continue;
        if (r2 > 1) {                                     // atmosphere halo just beyond the disk
          const rim = clamp(1 - (Math.sqrt(r2) - 1) / 0.35);
          g.setI(y * COLS + x, ramp(rim * 0.4), 40 * rim, 90 * rim, 190 * rim);
          continue;
        }
        const nz = Math.sqrt(1 - r2);
        // view normal -> world lon/lat (undo tilt about X, then spin about Y)
        const vy = ny * ct - nz * st, vz = ny * st + nz * ct, vx = nx;
        const wx = vx * cr + vz * sr, wz = -vx * sr + vz * cr, wy = vy;
        const lat = Math.asin(clamp(wy, -1, 1)), lon = Math.atan2(wx, wz);
        // continents
        const land = fbm(lon * 1.7 + 4, lat * 2.2 + 2, 5);
        const isLand = land > 0.52;
        const ice = Math.abs(lat) > 1.15 - land * 0.25;
        const diff = clamp(nx * LX + ny * LY + nz * LZ);  // sun on the view normal
        const night = diff < 0.08;
        let R0, G0, B0;
        if (ice) { R0 = 230; G0 = 240; B0 = 255; }
        else if (isLand) { const e = (land - 0.52) / 0.48; R0 = mix(40, 150, e); G0 = mix(110, 150, e); B0 = mix(40, 70, e); }
        else { const d = fbm(lon * 3 + t * 0.02, lat * 3, 2); R0 = 8 + d * 20; G0 = 40 + d * 50; B0 = 90 + d * 80; }
        let lit = 0.12 + diff * 1.15;
        let r = R0 * lit, gg = G0 * lit, b = B0 * lit;
        // night-side city lights on land
        if (night && isLand && h01((lon * 40) | 0, (lat * 40) | 0) > 0.82) { r += 230; gg += 190; b += 90; }
        // clouds
        if (S.clouds) { const cl = fbm(lon * 2.3 - t * 0.05, lat * 2.6 + t * 0.02, 4); if (cl > 0.56) { const c = (cl - 0.56) / 0.44 * (0.3 + diff); r = mix(r, 245, c); gg = mix(gg, 248, c); b = mix(b, 255, c); } }
        // atmosphere limb brighten on the day side
        const limb = (1 - nz) * diff; r += limb * 60; gg += limb * 90; b += limb * 150;
        g.setI(y * COLS + x, ramp(clamp(0.3 + (r + gg + b) / 700)), r, gg, b);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to spin the Earth · tap to clear the clouds',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.05, spread: 1.25 },
  };
})());
