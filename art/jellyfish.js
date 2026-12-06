/* "Jellyfish" — bioluminescent jellyfish pulsing through the deep, trailing long tentacles,
   with plankton drifting in the dark water.
   Move the pointer to push them away; tap to send a pulse of light through the bloom. */
ASCII.register('jellyfish', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 140, ROWS = 80, A = 0.5;
  const r = rng(808);
  const PAL = [[120, 200, 255], [255, 120, 220], [150, 255, 220], [180, 150, 255], [255, 180, 140]];
  const mk = (i) => ({ x: 15 + r() * (COLS - 30), y: r() * ROWS, rz: 4 + r() * 4, ph: r() * 6.28, sp: 2 + r() * 2.5, col: PAL[i % PAL.length], drift: (r() - 0.5) * 2 });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.j ??= Array.from({ length: 6 }, (_, i) => mk(i)); S.flash ??= 0; S.plk ??= Array.from({ length: 80 }, () => ({ x: r() * COLS, y: r() * ROWS, s: 0.3 + r() * 0.7 }));
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.flash = 1;
    S.flash = Math.max(0, S.flash - dt * 1.1);

    // deep water gradient
    for (let y = 0; y < ROWS; y++) { const v = y / ROWS, b = mix(2, 20, v); for (let x = 0; x < COLS; x++) g.setI(y * COLS + x, ASCII.gi('·'), 2 + b * 0.2, 6 + b * 0.5, 14 + b); }
    // plankton
    for (const p of S.plk) { p.y -= p.s * 6 * dt; if (p.y < 0) { p.y = ROWS; p.x = r() * COLS; } const tw = 0.4 + 0.6 * Math.sin(t * 2 + p.x); g.set(p.x, p.y, '·', 40 * tw + 10, 90 * tw + 20, 120 * tw + 30, 1); }

    for (const j of S.j) {
      const pulse = Math.sin(t * j.sp + j.ph);            // -1..1 bell contraction
      const open = 0.7 + 0.3 * pulse;                      // bell width factor
      const thrust = clamp(pulse, 0, 1);                   // jet upward on contraction
      j.y -= (0.6 + thrust * 2.4) * dt * 6;
      j.x += (j.drift + Math.sin(t * 0.4 + j.ph) * 0.6) * dt * 6;
      if (I.over) { const dx = j.x - I.x, dy = j.y - I.y, d = Math.hypot(dx, dy) + 1e-3; const push = clamp(1 - d / 40) * 24; j.x += dx / d * push * dt; j.y += dy / d * push * dt; }
      if (j.y < -12) { j.y = ROWS + 10; j.x = 15 + r() * (COLS - 30); }
      if (j.x < 6) j.x = 6; if (j.x > COLS - 6) j.x = COLS - 6;
      const glow = 0.55 + 0.45 * ((pulse + 1) / 2) + S.flash;
      const [cr, cg, cb] = j.col;
      // bell: a dome arc, wider when it opens
      const rx = j.rz * (0.85 + open * 0.5), ry = j.rz * 0.85;
      for (let a = -1.5; a <= 1.5; a += 0.11) {
        const x = j.x + Math.sin(a) * rx, y = j.y - Math.cos(a) * ry;
        const edge = 0.6 + 0.4 * Math.cos(a);
        g.set(x, y, '▓', cr * glow * edge, cg * glow * edge, cb * glow * edge, 5);
      }
      // scalloped rim at the bell's base
      for (let a = -1.5; a <= 1.5; a += 0.1) { const x = j.x + Math.sin(a) * rx; g.set(x, j.y + 0.5 + (1 - Math.cos(a)) * 0.45, '═', cr * glow, cg * glow, cb * glow, 6); }
      g.set(j.x, j.y - ry * 0.3, '●', cr, cg, cb, 6);      // inner glow
      // tentacles trailing below, waving
      const tn = 5;
      for (let ti = 0; ti < tn; ti++) {
        const tx0 = j.x + (ti - (tn - 1) / 2) * (rx * 2 / tn);
        for (let s = 1; s < 18; s++) {
          const f = s / 18;
          const wav = Math.sin(t * 3 - s * 0.5 + j.ph + ti) * s * 0.18 * open;
          const x = tx0 + wav + (ti - (tn - 1) / 2) * 0.3;
          const y = j.y + ry * 0.2 + s;
          const b = glow * (1 - f) * 0.8;
          if (b < 0.08) continue;
          g.set(x, y, f < 0.5 ? '|' : '·', cr * b, cg * b, cb * b, 4);
        }
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 3, sim: true, frame, weight: 'bold',
    hint: 'move to push them away · tap for a pulse of light',
    bloom: { strength: 1.6, knee: 0.3, weights: [0.7, 1.0, 0.95, 0.8], exposure: 1.15, spread: 1.5 },
  };
})());
