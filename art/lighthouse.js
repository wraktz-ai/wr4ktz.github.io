/* "Lighthouse" — a beam sweeping from a striped tower out over a dark, breathing sea, stars above,
   the light scattering on the swell. Drag to aim the beam by hand; tap for a brighter flash. */
ASCII.register('lighthouse', (() => {
  const { clamp, mix, h01, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 52, HOR = Math.round(ROWS * 0.6);
  const TX = Math.round(COLS * 0.5), LAMPY = HOR - 18, LAMPX = TX;

  function init(S) { S.t = 0; S.aim = null; S.flash = 0; S.stars = []; for (let i = 0; i < 70; i++) S.stars.push({ x: Math.random() * COLS, y: Math.random() * (HOR - 2), k: Math.random() }); }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    if (I.down) S.aim = Math.atan2(I.y - LAMPY, (I.x - LAMPX) / 2);
    const beamA = S.aim != null && I.down ? S.aim : -0.5 + Math.sin(T * 0.5) * 1.15;   // sweep when idle
    if (I.taps.length) S.flash = 1;
    S.flash = Math.max(0, S.flash - dt * 1.3);
    const lit = 0.8 + 0.6 * S.flash;

    // stars
    for (const s of S.stars) { const tw = 0.4 + 0.6 * Math.max(0, Math.sin(T * 1.6 + s.k * 6.28)); g.set(s.x, s.y, s.k > 0.85 ? '+' : '.', 150 * tw + 40, 160 * tw + 40, 200 * tw + 45, 1); }

    // the beam: a bright cone from the lamp
    for (let y = 1; y < HOR; y++) for (let x = 0; x < COLS; x++) {
      const dx = (x - LAMPX) / 2, dy = y - LAMPY, d = Math.hypot(dx, dy);
      if (d < 1) continue;
      const ang = Math.atan2(dy, dx);
      let da = Math.abs(((ang - beamA + Math.PI) % (2 * Math.PI)) - Math.PI);
      const cone = clamp(1 - da / 0.33) ** 2;                 // inside the cone
      const falloff = clamp(1 - d / 70);
      const v = cone * falloff * lit * (0.6 + 0.4 * noise(x * 0.1 - T, y * 0.1));
      if (v > 0.05) g.set(x, y, v > 0.4 ? ramp(clamp(0.3 + v)) : '.', 255 * v, (220 * v + 20), (160 * v + 30), 4);
    }

    // sea
    for (let y = HOR; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = y - HOR;
      const wave = Math.sin(x * 0.35 - T * 3 + d * 0.6) * Math.sin(x * 0.13 + T * 1.5);
      let v = 0.28 + 0.2 * wave + 0.25 * (1 - d / (ROWS - HOR));
      // beam glitter reflected on the water under the lamp
      const refl = clamp(1 - Math.abs(x - (LAMPX + Math.cos(beamA) * (d * 3))) / 10) * clamp(1 - d / 10) * lit;
      v = clamp(v + refl * (0.5 + 0.5 * Math.sin(x + T * 8)));
      g.set(x, y, v > 0.6 ? '~' : ramp(0.3 + v * 0.5), mix(14, 190, v), mix(40, 200, v), mix(70, 220, v), 2);
    }

    // the tower (tapered, red/white bands), on a rock
    for (let y = LAMPY + 2; y < HOR; y++) {
      const k = (y - (LAMPY + 2)) / (HOR - (LAMPY + 2));
      const w = Math.round(2 + k * 4);
      const band = (Math.floor((y) / 2) % 2) === 0;
      for (let dx = -w; dx <= w; dx++) {
        const r = band ? 220 : 240, gg = band ? 60 : 240, b = band ? 55 : 245;
        g.set(TX + dx, y, Math.abs(dx) === w ? '|' : '#', r, gg, b, 3);
      }
    }
    // lamp room glow
    for (let dy = -2; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) g.set(TX + dx, LAMPY + dy, Math.abs(dx) > 2 ? '/' : '#', 255, mix(210, 255, lit), mix(120, 200, lit), 6);
    g.set(TX, LAMPY, '*', 255, 255, 230, 8);
    // rock base
    for (let x = TX - 8; x <= TX + 8; x++) { const h = Math.round(HOR + 2 - Math.abs(x - TX) * 0.3); for (let y = HOR; y <= h; y++) if (y < ROWS) g.set(x, y, '#', 30, 34, 42, 2); }
  }

  return { cols: COLS, rows: ROWS, still: 2.0, sim: true, frame, weight: 'bold',
    hint: 'drag to aim the beam · tap to flash',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.6], exposure: 1.12, spread: 1.35 } };
})());
