/* "Synthwave" — a banded retro sun sinking to a neon grid that races toward you over
   a dark mountain horizon, all scanlines and magenta-cyan glow.
   Move the pointer to steer the grid; tap to send a pulse down it. */
ASCII.register('synthwave', (() => {
  const { clamp, mix, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 172, ROWS = 86, A = 0.5;
  const HZ = Math.round(ROWS * 0.46);

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.scroll ??= 0; S.vx ??= COLS / 2; S.pulse ??= [];
    const dt = Math.min(I.dt, 0.05);
    S.scroll += dt * 1.4;
    for (const _ of I.taps) S.pulse.push(t);
    S.pulse = S.pulse.filter((p) => t - p < 2);
    const vx = S.vx = mix(S.vx, I.over ? clamp(I.x, COLS * 0.25, COLS * 0.75) : COLS / 2, 0.08);

    // sky gradient (indigo → magenta toward horizon) + a few stars
    for (let y = 0; y < HZ; y++) { const v = y / HZ; for (let x = 0; x < COLS; x++) {
      let R = mix(20, 120, v), G = mix(8, 24, v), B = mix(50, 110, v);
      if ((x * 13 + y * 29) % 61 === 0 && y < HZ * 0.6) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + x); R += 160 * tw; G += 160 * tw; B += 180 * tw; }
      g.setI(y * COLS + x, ramp(0.12 + v * 0.22), R, G, B);
    } }
    // the sun: banded disk, yellow low → magenta high
    const SR = HZ * 0.62, scx = COLS / 2, scy = HZ - 2;
    for (let y = scy - SR; y <= scy + SR * 0.2; y++) for (let x = scx - SR / A; x <= scx + SR / A; x++) {
      const nx = (x - scx) * A, ny = y - scy; if (nx * nx + ny * ny > SR * SR) continue;
      const f = clamp((scy - y) / SR);                     // 0 bottom … 1 top
      const slit = (scy - y) % Math.max(2, 6 - f * 4);     // gaps widen toward the bottom
      if (y > scy - SR * 0.5 && slit < 1.2) continue;
      g.setI((y | 0) * COLS + (x | 0), ramp(0.5 + f * 0.3), mix(255, 230, f), mix(210, 40, f), mix(90, 170, f));
    }
    // mountains on the horizon
    for (let x = 0; x < COLS; x++) { const h = HZ - (noise(x * 0.06, 2) * 7 + noise(x * 0.2, 5) * 3); for (let y = h | 0; y < HZ + 1; y++) g.setI(y * COLS + x, ASCII.gi('▓'), 30, 8, 44); }
    // horizon glow line
    for (let x = 0; x < COLS; x++) g.setI(HZ * COLS + x, ASCII.gi('═'), 255, 90, 200);

    const pulseAt = (p) => 1 - clamp((t - p) / 2);          // tap pulse travels toward viewer
    // grid floor: receding horizontal lines + converging verticals
    const spread = (COLS * 0.5) / 1.0;
    for (let i = 1; i < 46; i++) {
      const z = i - (S.scroll % 1);
      const sy = HZ + 1 + (ROWS - HZ - 1) * (1 - 1 / (1 + z * 0.42));
      if (sy >= ROWS) continue;
      const near = (sy - HZ) / (ROWS - HZ);
      let b = 0.25 + near * 0.9;
      for (const p of S.pulse) { const pf = pulseAt(p); if (Math.abs(near - pf) < 0.08) b += 1.2; }
      const R = 60 * b, G = 230 * b, B = 230 * b;
      for (let x = 0; x < COLS; x++) g.set(x, sy, '─', R, G * 0.9, B, 2);
    }
    for (let vxi = -12; vxi <= 12; vxi++) {
      for (let y = HZ + 1; y < ROWS; y++) {
        const p = (y - HZ) / (ROWS - HZ);
        const x = vx + vxi * p * (spread / 12);
        if (x < 0 || x >= COLS) continue;
        const b = 0.3 + p * 0.8;
        g.set(x, y, '│', 180 * b, 40 * b, 190 * b, 3);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to steer the grid · tap to send a pulse',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.7], exposure: 1.15, spread: 1.4 },
  };
})());
