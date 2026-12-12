/* "Phoenix" — a firebird beating its wings in a storm of embers, tail streaming, a halo of heat
   around it. Drag to steer it across the frame; tap to flare its wings and throw a burst of sparks. */
ASCII.register('phoenix', (() => {
  const { clamp, mix, h01, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 116, ROWS = 56;

  function init(S) { S.t = 0; S.x = COLS / 2; S.y = ROWS / 2; S.flare = 0; S.parts = []; }
  const fire = (v) => { v = clamp(v); return [255, mix(40, 230, v), mix(0, 90, v * v)]; };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    // steer toward pointer, else drift in a slow figure
    const tx = I.over ? I.x : COLS / 2 + Math.sin(T * 0.5) * 22;
    const ty = I.over ? I.y : ROWS / 2 + Math.sin(T * 0.9) * 8;
    S.x = mix(S.x, tx, clamp(dt * 3)); S.y = mix(S.y, ty, clamp(dt * 3));
    if (I.taps.length) { S.flare = 1; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, sp = 20 + Math.random() * 30; S.parts.push({ x: S.x, y: S.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, life: 0, k: Math.random() }); } }
    S.flare = Math.max(0, S.flare - dt * 1.6);

    const beat = Math.sin(T * 6);                              // wingbeat
    const span = 20 + 8 * beat + S.flare * 8;
    const cx = S.x, cy = S.y;

    // heat halo
    for (let dy = -10; dy <= 12; dy++) for (let dx = -26; dx <= 26; dx++) {
      const d = Math.hypot(dx / 2.2, dy);
      const h = Math.exp(-d / (7 + 4 * S.flare)) * (0.4 + 0.3 * noise(dx * 0.2 + T, dy * 0.2));
      if (h > 0.12 && h01((cx + dx) | 0, (cy + dy) | 0) > 0.72) { const [r, gg, b] = fire(h); g.set(cx + dx, cy + dy, '.', r * h * 1.4, gg * h, b * h, 2); }
    }

    // wings: two arcs sweeping up from the body, feathers as flame streaks
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 46; i++) {
        const u = i / 45;                                      // 0 body .. 1 wingtip
        const wx = side * u * span;
        const lift = -Math.sin(u * Math.PI) * (9 + 5 * beat) - u * 2;
        const flap = Math.sin(u * 3 - T * 6) * 1.5 * u;
        const x = cx + wx, y = cy + lift + flap;
        const v = clamp((1 - u) * 0.6 + 0.5 + 0.3 * beat);
        const [r, gg, b] = fire(v);
        g.set(x, y, u > 0.8 ? '/' : v > 0.75 ? '#' : ramp(0.4 + v * 0.5), r, gg, b, 6);
        // trailing feather embers off the tip
        if (u > 0.5 && h01(i, (T * 10 | 0)) > 0.7) g.set(x, y + 1 + (T * 6 % 3), '*', r, gg * 0.8, b, 5);
      }
    }

    // body + head
    for (let i = 0; i < 10; i++) { const y = cy - 4 + i, v = clamp(1 - i / 12); const [r, gg, b] = fire(0.6 + 0.4 * v); g.set(cx, y, i < 2 ? '@' : '#', r, gg, b, 7); }
    g.set(cx, cy - 5, '^', 255, 240, 160, 8);                  // beak/crest
    // tail streaming down-back
    for (let i = 0; i < 24; i++) { const u = i / 23; const x = cx - Math.sin(T * 2) * 2 - u * 2; const y = cy + 5 + i; const v = clamp(1 - u); const [r, gg, b] = fire(v * 0.9); if (h01(i, (T * 8 | 0)) > 0.25) g.set(x + Math.sin(u * 6 + T * 3) * 3, y, v > 0.5 ? '|' : '.', r, gg, b, 5); }

    // burst particles
    S.parts = S.parts.filter((p) => { p.life += dt; p.vy += 10 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const v = clamp(1 - p.life / 1.3); if (v <= 0) return false; const [r, gg, b] = fire(v * p.k + 0.2); g.set(p.x, p.y, v > 0.6 ? '*' : '.', r, gg, b, 5); return true; });
  }

  return { cols: COLS, rows: ROWS, still: 1.31, sim: true, frame, weight: 'bold',
    hint: 'move to steer the phoenix · tap to flare',
    bloom: { strength: 1.6, knee: 0.26, weights: [0.8, 1.0, 0.95, 0.7], exposure: 1.15, spread: 1.4 } };
})());
