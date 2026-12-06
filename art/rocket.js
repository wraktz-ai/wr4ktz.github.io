/* "Rocket" — a rocket climbing out of the blue into black space, flame and smoke
   roaring below, stars streaking past as it accelerates.
   Steer left and right with the pointer; press and hold to fire the engines. */
ASCII.register('rocket', (() => {
  const { rng, clamp, mix, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 116, ROWS = 86, A = 0.5;
  const r = rng(321);
  const FIRE = [[120, 30, 10], [255, 120, 20], [255, 210, 90], [255, 250, 220]];
  const fcol = (v) => { v = clamp(v) * 3; const i = v | 0, f = v - i, a = FIRE[i], b = FIRE[Math.min(3, i + 1)]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.alt ??= 90; S.thrust ??= 0.2; S.rx ??= COLS / 2; S.stars ??= Array.from({ length: 80 }, () => ({ x: r() * COLS, y: r() * ROWS, z: 0.3 + r() * 0.7 }));
    const dt = Math.min(I.dt, 0.05);
    const want = I.down ? 1 : 0.2;                          // hold = full burn, idle = gentle climb
    S.thrust = mix(S.thrust, want, 0.08);
    S.alt += S.thrust * 60 * dt;
    if (I.over) S.rx = mix(S.rx, clamp(I.x, 14, COLS - 14), 0.12);
    const sway = Math.sin(t * 2) * (1.2 - S.thrust);       // wobble more when idling
    const rx = S.rx + sway, ry = ROWS * 0.46;
    const space = clamp(S.alt / 400);                      // 0 sky … 1 space

    // sky → space gradient
    for (let y = 0; y < ROWS; y++) { const v = y / ROWS; for (let x = 0; x < COLS; x++) {
      const b = mix(mix(120, 8, space), mix(30, 2, space), v);
      g.setI(y * COLS + x, ramp(0.1 + b / 300), b * 0.4, b * 0.55, b);
    } }
    // stars streak downward, faster with thrust (more visible higher up)
    for (const s of S.stars) {
      s.y += (10 + S.thrust * 90) * s.z * dt; if (s.y > ROWS) { s.y = 0; s.x = r() * COLS; }
      const v = s.z * space; if (v < 0.05) continue;
      const streak = S.thrust > 0.5 ? 1 : 0;
      g.set(s.x, s.y, streak ? '|' : '·', 200 * v + 20, 210 * v + 20, 255 * v + 20, 1);
      if (streak) g.set(s.x, s.y - 1, '·', 120 * v, 125 * v, 150 * v, 1);
    }

    // exhaust: flame then smoke, scaled by thrust
    const plume = (6 + S.thrust * 30) | 0;
    for (let k = 0; k < plume; k++) {
      const f = k / plume, y = ry + 6 + k;
      const wj = (1.5 + S.thrust * 3) * (1 - f) + fbm(k * 0.4, t * 6, 2) * 2;
      for (let dx = -wj; dx <= wj; dx += 1) {
        const edge = clamp(1 - Math.abs(dx) / Math.max(0.8, wj));
        const heat = clamp((1 - f) * edge * (0.6 + fbm(dx * 0.5 + rx, y * 0.3 - t * 8, 2) * 0.9) * (0.4 + S.thrust));
        if (heat < 0.12) continue;
        if (f < 0.5) { const [cr, cg, cb] = fcol(heat); g.set(rx + dx, y, ramp(0.3 + heat * 0.7), cr, cg, cb, 3); }
        else { const s = heat * 90; g.set(rx + dx, y, ramp(heat * 0.5), s, s, s * 1.05, 2); }  // smoke
      }
    }

    // the rocket itself (nose, body, window, fins)
    const put = (dx, dy, ch, cr, cg, cb) => g.set(rx + dx, ry + dy, ch, cr, cg, cb, 6);
    put(0, -6, '▲', 255, 80, 60);
    for (let dy = -5; dy <= 4; dy++) for (let dx = -1; dx <= 1; dx++) { const sh = 0.7 + 0.3 * (dx + 1) / 2; put(dx, dy, '█', 210 * sh, 214 * sh, 230 * sh); }
    put(0, -2, '●', 90, 200, 255);                         // window
    put(-2, 3, '◣', 220, 70, 60); put(2, 3, '◢', 220, 70, 60);
    put(-2, 4, '/', 180, 60, 50); put(2, 4, '\\', 180, 60, 50);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 1.5, frame, weight: 'bold',
    hint: 'move to steer · press and hold to fire the engines',
    bloom: { strength: 1.4, knee: 0.32, weights: [0.7, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.3 },
  };
})());
