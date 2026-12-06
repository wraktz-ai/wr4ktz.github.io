/* "Ocean" — rolling swells to the horizon under a low sun, foam on the crests,
   and a glittering sun-glint path across the water.
   Drag to push a swell across the surface; tap to drop a splash. */
ASCII.register('ocean', (() => {
  const { clamp, mix, fbm, h01, smooth } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 72, A = 0.5;
  const HZ = Math.round(ROWS * 0.34);                 // horizon row
  const SX = COLS * 0.62;                              // sun column

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.rings ??= []; S.swell ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) { S.rings.push({ x: tp.x, y: Math.max(tp.y, HZ + 1), t }); if (S.rings.length > 6) S.rings.shift(); }
    if (I.down && I.over) { S.swell = clamp(S.swell + dt * 2.2); S.px = I.x; }
    else S.swell = Math.max(0, S.swell - dt * 0.9);

    const SY = HZ - 9;                                   // sun sits above the horizon
    // ---- sky: gradient, a low sun with glow, drifting cloud ----
    for (let y = 0; y < HZ; y++) {
      const sky = y / HZ;
      for (let x = 0; x < COLS; x++) {
        const dsun = Math.hypot((x - SX) * A, y - SY);
        const glow = clamp(1 - dsun / 30), disk = dsun < 8;
        const cloud = smooth(0.58, 0.95, fbm(x * 0.05 + t * 0.03, y * 0.12, 3)) * clamp(sky * 1.4);
        let r = mix(14, 96, sky) + glow * glow * 240 + cloud * 30;
        let gg = mix(16, 92, sky) + glow * glow * 180 + cloud * 30;
        let b = mix(34, 110, sky) + glow * glow * 96 + cloud * 36;
        if (disk) { r = 255; gg = 240; b = 188; }
        const lum = clamp((r + gg + b) / 430);
        if (lum < 0.13 && !disk) continue;
        g.setI(y * COLS + x, ramp(clamp(lum * 0.92)), r, gg, b);
      }
    }
    // ---- sea: swells rolling toward the viewer, foam crests, a sun-glint path ----
    for (let y = HZ; y < ROWS; y++) {
      const d = (y - HZ) / (ROWS - HZ);                 // 0 far … 1 near
      const rf = 1.5 - d * 1.05;                         // crest lines: tight at the horizon, spaced up close
      const amp = 0.5 + d * 0.8;
      for (let x = 0; x < COLS; x++) {
        const roll = y * rf - t * 2.6 + Math.sin(x * 0.045 + t * 0.5 + y * 0.05) * 1.8;
        let w = Math.sin(roll) * 0.7 + Math.sin(roll * 0.47 - 1) * 0.3
          + (fbm(x * 0.07 + t * 0.3, y * 0.25 - t * 0.4, 2) - 0.5) * 0.45;
        if (S.swell > 0 && S.px != null) w += S.swell * Math.cos((x - S.px) * 0.09) * Math.exp(-Math.abs(x - S.px) * 0.02) * (0.6 + d);
        for (const rg of S.rings) {
          const age = t - rg.t; if (age < 0 || age > 1.6) continue;
          if (Math.abs(Math.hypot((x - rg.x) * A, y - rg.y) - age * 30) < 2.5) w += (1 - age / 1.6) * 1.6;
        }
        const crest = clamp(w * amp * 0.5 + 0.5);
        const glint = clamp(1 - Math.abs(x - SX) / (3 + d * 24)) * smooth(0.52, 0.9, crest) * (0.45 + 0.7 * h01(x, y + (t * 20 | 0)));
        let r, gg, b;
        if (crest > 0.78) { const f = (crest - 0.78) / 0.22; r = mix(70, 225, f); gg = mix(160, 248, f); b = mix(180, 255, f); }
        else { r = mix(5, 26, crest); gg = mix(26, 128, crest); b = mix(52, 158, crest); }
        const hz = (1 - d) * (1 - d);                    // bright haze band along the horizon
        r += glint * 230 + hz * 70; gg += glint * 205 + hz * 70; b += glint * 150 + hz * 86;
        g.setI(y * COLS + x, ramp(clamp(0.24 + crest * 0.66 + glint)), r, gg, b);
      }
    }
  }
  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2.5, frame, weight: 'bold',
    hint: 'drag to push a swell · tap to make a splash',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.05, spread: 1.2 },
  };
})());
