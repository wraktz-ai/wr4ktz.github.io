/* "Tornado" — a funnel grinding across the plains under a low wall of storm, debris spiralling up
   the vortex, dust kicking at the ground. Drag to steer it over the land; tap to make it rage. */
ASCII.register('tornado', (() => {
  const { clamp, mix, h01, noise, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 54, GND = ROWS - 4;

  function init(S) { S.t = 0; S.cx = COLS / 2; S.rage = 0.5; S.deb = []; for (let i = 0; i < 90; i++) S.deb.push(mk()); }
  function mk() { return { a: Math.random() * 6.28, y: Math.random(), s: 0.5 + Math.random(), k: Math.random() }; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.cx = mix(S.cx, I.over ? I.x : COLS / 2 + Math.sin(T * 0.3) * 24, clamp(dt * 2));
    if (I.taps.length) S.rage = 1;
    S.rage = Math.max(0.45, S.rage - dt * 0.2);
    const rage = S.rage;

    // storm clouds along the top
    for (let y = 0; y < 9; y++) for (let x = 0; x < COLS; x++) {
      const n = fbm(x * 0.05 + T * 0.1, y * 0.2);
      const v = clamp(n * (1.1 - y / 9));
      if (v > 0.35) g.set(x, y, v > 0.6 ? '#' : ramp(0.4 + v * 0.3), 40 + v * 30, 44 + v * 30, 56 + v * 36, 1);
    }

    // the funnel: widening toward the clouds, narrow at the touchdown
    const topW = 20 * rage, botW = 3;
    for (let y = 6; y < GND; y++) {
      const k = (y - 6) / (GND - 6);                           // 0 top .. 1 ground
      const w = mix(topW, botW, k) * (1 + 0.12 * Math.sin(y * 0.4 - T * 4));
      const cx = S.cx + Math.sin(y * 0.18 + T * 1.3) * (6 * (1 - k)) + Math.sin(T * 2) * 2;
      const spin = T * (9 + 6 * rage);
      for (let side = -1; side <= 1; side += 2) {
        for (let o = 0; o < w; o += 1) {
          const band = Math.sin((o / w) * 3.14);
          const phase = Math.sin(o * 0.6 + y * 0.5 - spin);
          const v = clamp((0.25 + 0.6 * band) * (0.5 + 0.5 * phase) * (0.7 + 0.5 * rage));
          if (v < 0.12) continue;
          const ch = phase > 0.5 ? '/' : phase < -0.5 ? '\\' : v > 0.6 ? '#' : ramp(0.3 + v * 0.5);
          const x = cx + side * o;
          g.set(x, y, ch, mix(70, 150, v), mix(70, 150, v), mix(90, 175, v), 3);
        }
      }
    }
    // debris spiralling up the vortex
    for (const d of S.deb) {
      d.y -= dt * d.s * (0.3 + 0.5 * rage); d.a += dt * (4 + 5 * rage) * d.s;
      if (d.y < 0) Object.assign(d, mk(), { y: 1 });
      const k = d.y;                                            // 1 ground .. 0 top
      const w = mix(botW, topW, 1 - k) * (0.6 + 0.4 * d.k);
      const yy = mix(6, GND, 1 - k);
      const cx = S.cx + Math.sin(yy * 0.18 + T * 1.3) * (6 * k) + Math.sin(T * 2) * 2;
      const x = cx + Math.cos(d.a) * w;
      const f = clamp(0.4 + 0.6 * Math.sin(d.a));
      g.set(x, yy, d.k > 0.7 ? '*' : '.', mix(90, 190, f), mix(80, 160, f), mix(70, 140, f), 4);
    }

    // ground + dust fan at the touchdown
    for (let x = 0; x < COLS; x++) {
      g.set(x, GND, '=', 44, 40, 34, 2);
      for (let y = GND + 1; y < ROWS; y++) if (h01(x, y * 3) > 0.7) g.set(x, y, '.', 50, 46, 40, 1);
    }
    for (let i = 0; i < 40 * rage; i++) {
      const a = Math.random() * 3.14, r = Math.random() * 16 * rage;
      g.set(S.cx + Math.cos(a) * r * 1.6 * (Math.random() < 0.5 ? -1 : 1), GND - Math.sin(a) * r * 0.4, '.', 120, 108, 92, 3);
    }
  }

  return { cols: COLS, rows: ROWS, still: 2.6, sim: true, frame, weight: 'bold',
    hint: 'move to steer the funnel · tap to rage',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.6, 1.0, 0.85, 0.6], exposure: 1.08, spread: 1.2 } };
})());
