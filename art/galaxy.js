/* "Galaxy" — a spiral of stars wheeling around a bright core.
   Move the pointer to drop a gravity well and bend their orbits toward you;
   tap to trigger a supernova that blows them outward in a flash. */
ASCII.register('galaxy', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 132, ROWS = 60, A = 0.5, LOOP = 1e9, NUM = 1400;
  const CX = COLS / 2, CY = ROWS / 2, SCALE = ROWS * 0.46;
  const r = rng(31337);

  function seed() {
    const P = new Float32Array(NUM * 4);   // x,y,vx,vy in world units (half-height=1)
    for (let i = 0; i < NUM; i++) {
      const arm = (i % 2) * Math.PI;
      const rr = Math.pow(r(), 0.6) * 1.35 + 0.04;
      const a = arm + rr * 3.1 + (r() - 0.5) * 0.5;      // two logarithmic arms + scatter
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.62;
      const v = 0.9 / Math.sqrt(rr + 0.15);               // orbital speed
      P[i * 4] = x; P[i * 4 + 1] = y;
      P[i * 4 + 2] = -Math.sin(a) * v; P[i * 4 + 3] = Math.cos(a) * v * 0.62;
    }
    return P;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    const P = S.P ??= seed();
    S.flash ??= 0;
    const dt = Math.min(I.dt, 0.05);
    // pointer -> world coords for the gravity well
    const wx = I.over ? (I.x - CX) * A / SCALE : 0, wy = I.over ? (I.y - CY) / SCALE : 0;
    const well = I.over ? 1 : 0;
    let blast = 0, bx = 0, by = 0;
    for (const tp of I.taps) { blast = 1; bx = (tp.x - CX) * A / SCALE; by = (tp.y - CY) / SCALE; S.flash = t; }

    for (let i = 0; i < NUM; i++) {
      let x = P[i * 4], y = P[i * 4 + 1], vx = P[i * 4 + 2], vy = P[i * 4 + 3];
      const d2 = x * x + y * y + 0.02, inv = 1 / d2, d = Math.sqrt(d2);
      // core gravity (keeps the circular orbits: G ≈ v²·r ≈ 0.81)
      const gf = 0.81 * inv * dt;
      vx -= (x / d) * gf; vy -= (y / d) * gf;
      if (well) {
        const dx = wx - x, dy = wy - y, dd = dx * dx + dy * dy + 0.05;
        vx += dx / dd * 0.9 * dt; vy += dy / dd * 0.9 * dt;
      }
      if (blast) {
        const dx = x - bx, dy = y - by, dd = Math.sqrt(dx * dx + dy * dy) + 0.05;
        vx += dx / dd * 2.4 * clamp(1 - dd); vy += dy / dd * 2.4 * clamp(1 - dd);
      }
      x += vx * dt; y += vy * dt;
      vx *= 0.999; vy *= 0.999;
      // keep them home: gentle pull back if flung far
      if (x * x + y * y > 3) { vx -= x * 0.3 * dt; vy -= y * 0.3 * dt; }
      P[i * 4] = x; P[i * 4 + 1] = y; P[i * 4 + 2] = vx; P[i * 4 + 3] = vy;

      const sx = CX + x * SCALE / A, sy = CY + y * SCALE;
      const xi = sx | 0, yi = sy | 0;
      if (xi < 0 || yi < 0 || xi >= COLS || yi >= ROWS) continue;
      const rr = Math.sqrt(x * x + y * y);
      // hot blue-white core, cooling to gold/red arms
      const hot = clamp(1 - rr * 0.9);
      const R = mix(210, 150, hot) + 100 * hot;
      const G = mix(140, 200, hot) + 55 * hot;
      const B = mix(70, 255, hot) + 60 * hot;
      const glow = 0.85 + 0.35 * hot;
      g.set(xi, yi, rr < 0.08 ? '@' : hot > 0.5 ? '*' : rr < 0.9 ? '*' : '.', R * glow, G * glow, B * glow, hot);
    }
    // core + supernova flash
    const fl = clamp(1 - (t - S.flash) / 0.8);
    const coreR = 2 + fl * 6;
    for (let dy = -coreR; dy <= coreR; dy++) for (let dx = -coreR * 2; dx <= coreR * 2; dx++) {
      const d = Math.hypot(dx * A, dy); if (d > coreR) continue;
      const v = clamp(1 - d / coreR) * (0.8 + fl);
      g.set(CX + dx, CY + dy, '@', 255 * v, 230 * v, 255 * v, 5 + v);
    }
  }

  return { cols: COLS, rows: ROWS, loop: 40, still: 1.5, sim: true, frame, weight: 'bold', hint: 'move to bend their orbits · tap for a supernova',
    bloom: { strength: 1.4, knee: 0.3, weights: [0.7, 0.9, 0.85, 0.7], exposure: 1.1, spread: 1.3 } };
})());
