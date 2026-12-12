/* "Volcano" — a mountain venting a fountain of molten rock into the night, lava arcing down the
   slopes, ash and sparks riding the heat. Tap to erupt; drag to lean the plume on the wind. */
ASCII.register('volcano', (() => {
  const { clamp, mix, h01, noise, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 112, ROWS = 56, GND = ROWS - 3, CX = COLS / 2;

  function init(S) { S.t = 0; S.wind = 0; S.erupt = 0.4; S.parts = []; S.lava = []; }
  // mountain outline: height of the slope at column x (returns y of the surface)
  function slope(x) { const d = Math.abs(x - CX) / (COLS * 0.46); return GND - (1 - d) * (ROWS * 0.5) - 2 + fbm(x * 0.2, 2) * 2; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.wind = mix(S.wind, I.down ? (I.nx - 0.5) * 2.4 : 0, clamp(dt * 2));
    if (I.taps.length) S.erupt = 1;
    // self-running eruption cycle so stills look alive
    S.erupt = Math.max(0.25, S.erupt - dt * 0.12) + (Math.sin(T * 0.4) > 0.985 ? 0.6 : 0);
    S.erupt = Math.min(1.2, S.erupt);
    const E = S.erupt;

    // sky glow over the crater
    const craterY = Math.round(slope(CX));
    for (let y = 0; y < craterY; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.hypot((x - CX) / 2.2, y - craterY);
      const glow = Math.exp(-d / (10 + 8 * E)) * E;
      if (glow > 0.05) g.set(x, y, h01(x, y) > 0.7 ? '.' : ' ', 180 * glow + 20, 70 * glow, 20 * glow, 1);
      else if (h01(x * 2 + 1, y * 3) > 0.995) g.set(x, y, '.', 120, 130, 150, 0);   // stars
    }

    // mountain body (dark basalt, warm near the top)
    for (let x = 0; x < COLS; x++) {
      const sy = Math.round(slope(x));
      for (let y = sy; y < GND; y++) {
        const warm = clamp((craterY - y + 6) / 8) * clamp(1 - Math.abs(x - CX) / 20) * E;
        const n = fbm(x * 0.15, y * 0.15);
        g.set(x, y, n > 0.55 ? '#' : ramp(0.4 + n * 0.3),
          mix(26, 220, warm) + n * 10, mix(30, 70, warm) + n * 8, mix(40, 30, warm) + n * 10, 1);
      }
    }
    // ground
    for (let x = 0; x < COLS; x++) for (let y = GND; y < ROWS; y++) g.set(x, y, '=', 22, 24, 30, 0);

    // spawn fountain particles from the crater
    const n = Math.round(E * 7);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * (0.7 + E * 0.5);
      const sp = (18 + Math.random() * 22) * (0.6 + E);
      S.parts.push({ x: CX + (Math.random() - 0.5) * 5, y: craterY, vx: Math.cos(a) * sp * 0.8, vy: Math.sin(a) * sp, life: 0, hot: 0.7 + Math.random() * 0.3, ash: Math.random() < 0.3 });
    }
    S.parts = S.parts.filter((p) => {
      p.life += dt; p.vy += 34 * dt; p.vx += S.wind * 6 * dt; p.x += p.vx * dt * 0.5; p.y += p.vy * dt;
      if (p.y >= slope(p.x) && p.vy > 0) { if (!p.ash && Math.random() < 0.5) S.lava.push({ x: p.x, y: p.y, vx: p.vx * 0.2, hot: p.hot }); return false; }
      if (p.x < 0 || p.x > COLS || p.y < 0) return false;
      const cool = clamp(1 - p.life / (p.ash ? 3 : 1.6));
      if (p.ash) g.set(p.x, p.y, h01(p.x | 0, p.y | 0) > 0.5 ? '*' : '.', 90 * cool + 20, 90 * cool + 18, 95 * cool + 20, 4);
      else g.set(p.x, p.y, cool > 0.6 ? '@' : '*', 255 * cool, mix(60, 230, cool * p.hot), mix(10, 60, cool), 6);
      return true;
    });

    // lava running down the slopes
    S.lava = S.lava.filter((l) => {
      const sy = slope(l.x);
      l.x += (l.x < CX ? -1 : 1) * dt * 7 + l.vx * dt; l.y = slope(l.x);
      l.hot -= dt * 0.28;
      if (l.hot <= 0 || l.x < 1 || l.x > COLS - 1) return false;
      g.set(l.x, l.y, l.hot > 0.5 ? '@' : 'o', 255, mix(30, 200, l.hot), mix(0, 40, l.hot), 5);
      g.set(l.x, l.y - 1, '.', 255 * l.hot, 120 * l.hot, 20 * l.hot, 4);
      return true;
    });
  }

  return { cols: COLS, rows: ROWS, still: 3.0, sim: true, frame, weight: 'bold',
    hint: 'tap to erupt · drag to lean the plume',
    bloom: { strength: 1.6, knee: 0.28, weights: [0.8, 1.0, 0.9, 0.7], exposure: 1.14, spread: 1.35 } };
})());
