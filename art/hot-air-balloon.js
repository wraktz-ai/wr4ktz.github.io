/* "Hot-Air Balloon" — a striped balloon drifting over rolling hills at dawn, the burner throwing
   light up into the envelope. Drag to blow it on the wind; tap the burner to flare and climb. */
ASCII.register('hot-air-balloon', (() => {
  const { clamp, mix, h01, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 108, ROWS = 56, HOR = ROWS - 10;
  const STRIPES = [[255, 110, 90], [255, 200, 110], [120, 200, 255], [200, 150, 255]];

  function init(S) { S.t = 0; S.bx = COLS * 0.5; S.by = 20; S.burn = 0; S.wind = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.wind = mix(S.wind, I.down ? (I.nx - 0.5) * 10 : 0, clamp(dt * 2));
    if (I.taps.length || I.down) S.burn = Math.min(1, S.burn + dt * 2);
    else S.burn = Math.max(0, S.burn - dt * 1.2);
    S.bx += (S.wind + Math.sin(T * 0.3) * 2) * dt; S.bx = (S.bx + COLS) % COLS;
    S.by += (-S.burn * 6 + 2.2) * dt; S.by = clamp(S.by, 8, 26);           // burner lifts, gravity sinks
    const sway = Math.sin(T * 1.1) * 0.6 * (0.5 + 0.5 * (1 - S.burn));

    // dawn sky
    for (let y = 0; y < HOR; y++) for (let x = 0; x < COLS; x++) {
      const k = y / HOR;
      const r = mix(60, 12, k), gg = mix(44, 20, k), b = mix(66, 48, k);
      if (h01(x * 3 + 1, y * 7) > 0.995 && y < HOR * 0.5) g.set(x, y, '.', 200, 200, 220, 0);
      else if (k < 0.55 && h01(x, y) > 0.985) g.set(x, y, '.', r + 40, gg + 20, b, 0);
    }
    // sun low on the horizon
    const sx = COLS * 0.2, sy = HOR - 6;
    for (let yy = -5; yy <= 5; yy++) for (let xx = -10; xx <= 10; xx++) { const d = Math.hypot(xx / 2, yy); if (d < 5) g.set(sx + xx, sy + yy, d < 3.5 ? '#' : ramp(0.5), 255, mix(150, 220, 1 - d / 5), mix(80, 150, 1 - d / 5), 5); }

    // the balloon envelope (teardrop), striped gores, shaded
    const R = 13, bx = S.bx + sway, by = S.by;
    for (let yy = -R; yy <= R + 2; yy++) {
      const ky = yy / R;
      let w;
      if (ky < 0) w = Math.sqrt(1 - ky * ky) * R;                           // round top
      else w = (1 - ky * 0.95) * R;                                         // taper to the mouth
      w = Math.max(0, w);
      for (let xx = -w; xx <= w; xx++) {
        const px = xx / R;
        const gore = Math.floor((Math.atan2(px, 0.0001) + 6.3) ) % 1;       // not used; stripe by x band
        const stripe = STRIPES[Math.floor(((xx + R) / (R)) * 2 + (yy < 0 ? 0 : 0)) % STRIPES.length];
        const sband = STRIPES[(Math.floor((xx + 100) / 3)) % STRIPES.length];
        const shade = clamp(0.5 + 0.45 * (1 - Math.abs(px)) - ky * 0.15 + S.burn * 0.2 * (ky > 0.2 ? 1 : 0));
        g.set(bx + xx, by + yy, '#', sband[0] * shade, sband[1] * shade, sband[2] * shade, 3);
      }
    }
    // burner flame at the mouth
    if (S.burn > 0.05) for (let i = 0; i < 10 * S.burn; i++) { const fx = bx + (Math.random() - 0.5) * 3, fy = by + R + 1 + Math.random() * 2; g.set(fx, fy, Math.random() < 0.5 ? '@' : '*', 255, mix(80, 220, Math.random()), 30, 7); }
    // ropes + basket
    for (const dx of [-3, 3]) for (let k = 0; k < 4; k++) g.set(bx + dx + k * (dx < 0 ? 1 : -1) * 0.2, by + R + 1 + k, '|', 150, 140, 120, 4);
    for (let yy = 0; yy < 2; yy++) for (let xx = -3; xx <= 3; xx++) g.set(bx + xx, by + R + 5 + yy, '#', 150, 100, 55, 5);

    // rolling hills
    for (let x = 0; x < COLS; x++) {
      const h = Math.round(HOR + 4 - 3 * Math.sin(x * 0.08) - 2 * fbm(x * 0.05, 2));
      for (let y = h; y < ROWS; y++) { const d = (y - h) / (ROWS - h); g.set(x, y, d > 0.5 ? '#' : ramp(0.4), mix(30, 12, d), mix(50, 22, d), mix(34, 18, d), 1); }
    }
  }

  return { cols: COLS, rows: ROWS, still: 1.6, sim: true, frame, weight: 'bold',
    hint: 'drag to catch the wind · tap the burner to climb',
    bloom: { strength: 1.35, knee: 0.34, weights: [0.6, 1.0, 0.85, 0.6], exposure: 1.1, spread: 1.2 } };
})());
