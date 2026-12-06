/* "Campfire" — logs, climbing flame, rising sparks and a warm glow on the dark ground.
   Move the pointer to fan the flames toward it; tap to stoke the fire. */
ASCII.register('campfire', (() => {
  const { rng, clamp, mix, fbm, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 72, A = 0.5;
  const r = rng(7);
  const CX = COLS / 2, BASE = ROWS - 8;                  // flame base row
  const FIRE = [[10, 10, 10], [120, 24, 8], [210, 70, 10], [255, 150, 24], [255, 220, 120], [255, 250, 220]];
  const col = (v) => {                                    // 0..1 → fire gradient
    v = clamp(v) * (FIRE.length - 1); const i = v | 0, f = v - i, a = FIRE[i], b = FIRE[Math.min(FIRE.length - 1, i + 1)];
    return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
  };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.sparks ??= []; S.stoke ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) { S.stoke = 1.2; for (let i = 0; i < 18; i++) S.sparks.push({ x: CX + (r() - 0.5) * 10, y: BASE, vx: (r() - 0.5) * 8, vy: -10 - r() * 16, life: 1 }); }
    S.stoke = Math.max(0, S.stoke - dt * 0.8);
    const lean = I.over ? clamp((I.nx - 0.5) * 2.4, -1.2, 1.2) : Math.sin(t * 0.7) * 0.15;
    const power = 1 + S.stoke;

    // warm ground glow
    for (let y = BASE - 2; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.hypot((x - CX) * A, (y - BASE) * 1.2);
      const gl = clamp(1 - d / 26) * (0.5 + 0.1 * Math.sin(t * 6)) * power;
      if (gl < 0.05) continue;
      g.set(x, y, ramp(gl * 0.5), 60 * gl + 10, 26 * gl + 6, 8 * gl, -2);
    }
    // the flame: heat field climbing and cooling, leaning with the wind
    for (let y = BASE; y > BASE - 40; y--) {
      const h = (BASE - y) / 36;                          // 0 base … 1 tip
      const width = (7 - h * 6) * power;                  // tapers upward
      const sway = lean * h * 10 + Math.sin(t * 3 - h * 5) * h * 3;
      for (let x = 0; x < COLS; x++) {
        const dx = x - (CX + sway);
        const edge = clamp(1 - Math.abs(dx) / Math.max(0.8, width));
        if (edge <= 0) continue;
        const turb = fbm(x * 0.2 + sway * 0.1, y * 0.18 - t * 4.5, 3);
        let heat = edge * (1.15 - h) * power * (0.55 + turb * 0.9);
        heat = clamp(heat);
        if (heat < 0.14) continue;
        const [cr, cg, cb] = col(heat);
        g.set(x, y, ramp(0.3 + heat * 0.7), cr, cg, cb, 2 + heat);
      }
    }
    // smoke above the tip
    for (let y = BASE - 36; y > 4; y--) {
      const h = (BASE - 36 - y) / 36;
      for (let x = 0; x < COLS; x++) {
        const dx = x - (CX + lean * 14 + Math.sin(t * 0.6 + y * 0.2) * (4 + h * 10));
        const s = clamp(1 - Math.abs(dx) / (6 + h * 14)) * fbm(x * 0.12, y * 0.1 - t * 1.2, 2) * (1 - h) * 0.5;
        if (s < 0.08) continue;
        const v = s * 70; g.set(x, y, ramp(s * 0.6), v, v * 1.02, v * 1.1, 1);
      }
    }
    // two crossed logs
    for (let k = -8; k <= 8; k++) {
      const b = 0.45 + 0.35 * h01(k, 3);
      g.set(CX + k, BASE + 2 + k * 0.18, Math.abs(k) > 6 ? '●' : '=', 120 * b, 68 * b, 32 * b, 6);   // ember-tipped ends
      g.set(CX + k, BASE + 3 - k * 0.18, Math.abs(k) > 6 ? '●' : '=', 108 * b, 60 * b, 28 * b, 6);
    }
    // sparks
    for (const s of S.sparks) {
      s.vy += 7 * dt; s.vy *= 0.99; s.vx *= 0.98;
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.7;
      if (s.life <= 0 || s.y < 2) { s.done = true; continue; }
      const v = s.life * (0.6 + 0.4 * Math.sin(t * 30 + s.x));
      const [cr, cg, cb] = col(0.6 + v * 0.4);
      g.set(s.x, s.y, s.life > 0.5 ? '✦' : '·', cr, cg, cb, 7);
    }
    S.sparks = S.sparks.filter((s) => !s.done);
    if (!I.over && r() < 0.3) S.sparks.push({ x: CX + (r() - 0.5) * 8, y: BASE - 4, vx: (r() - 0.5) * 6, vy: -8 - r() * 12, life: 1 });
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2.5, sim: true, frame, weight: 'bold',
    hint: 'move to fan the flames · tap to stoke the fire',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.7], exposure: 1.15, spread: 1.35 },
  };
})());
