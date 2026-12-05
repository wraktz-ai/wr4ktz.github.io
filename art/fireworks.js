/* "Fireworks" — rockets climb and burst into showers of colored sparks.
   Tap anywhere to launch one to that spot; it keeps firing on its own too. */
ASCII.register('fireworks', (() => {
  const { clamp, rng } = ASCII.util;
  const COLS = 150, ROWS = 76, A = 0.5, LOOP = 1e9, G = 9;
  const r = rng(7);
  const HUES = [[255, 70, 90], [255, 180, 60], [120, 220, 255], [170, 120, 255], [120, 255, 150], [255, 120, 220], [255, 240, 150]];

  function burst(S, x, y, col) {
    const n = 44 + (r() * 26 | 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + r() * 0.1, sp = 8 + r() * 22;
      S.sparks.push({ x, y, vx: Math.cos(a) * sp * A * 2, vy: Math.sin(a) * sp, life: 1, col, flick: r() });
    }
    S.flash = 1;
  }

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.rockets ??= []; S.sparks ??= []; S.next ??= 0.3; S.flash ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) S.rockets.push({ x: tp.x, y: ROWS - 1, tx: tp.x, ty: clamp(tp.y, 6, ROWS * 0.6), col: HUES[(r() * HUES.length) | 0] });
    S.next -= dt;
    if (S.next <= 0) { S.next = 0.5 + r() * 1.1; S.rockets.push({ x: 15 + r() * (COLS - 30), y: ROWS - 1, tx: 15 + r() * (COLS - 30), ty: 8 + r() * ROWS * 0.4, col: HUES[(r() * HUES.length) | 0] }); }

    // rockets rise toward their target, leaving a spark trail, then burst
    for (const k of S.rockets) {
      k.y -= 34 * dt; k.x += (k.tx - k.x) * clamp(dt * 2);
      g.set(k.x, k.y, '|', 255, 230, 180, 3);
      g.set(k.x, k.y + 1, '.', 200 * r(), 150 * r(), 90, 2);
      if (k.y <= k.ty) { burst(S, k.x, k.y, k.col); k.done = true; }
    }
    S.rockets = S.rockets.filter((k) => !k.done);

    // sparks: gravity, drag, fade
    for (const s of S.sparks) {
      s.vy += G * dt; s.vx *= 0.985; s.vy *= 0.985;
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.55;
      if (s.life <= 0) { s.done = true; continue; }
      const v = s.life * (0.7 + 0.3 * Math.sin(t0 * 30 + s.flick * 10));
      const ch = s.life > 0.6 ? '@' : s.life > 0.3 ? '*' : '.';
      g.set(s.x, s.y, ch, s.col[0] * v + 30, s.col[1] * v + 20, s.col[2] * v + 20, 1);
    }
    S.sparks = S.sparks.filter((s) => !s.done);
    if (S.sparks.length > 2000) S.sparks.splice(0, S.sparks.length - 2000);
    S.flash *= 0.9;
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 2, sim: true, frame, weight: 'bold', hint: 'tap to launch a firework',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.7], exposure: 1.1, spread: 1.3 } };
})());
