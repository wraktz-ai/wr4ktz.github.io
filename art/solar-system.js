/* "Solar System" — the Sun and eight planets wheeling on their orbits, with trails.
   Drag to tip the whole system and spin your point of view; tap to fling in a comet. */
ASCII.register('solar-system', (() => {
  const { clamp, mix } = ASCII.util;
  const COLS = 158, ROWS = 70, A = 0.5, LOOP = 1e9;
  const CX = COLS / 2, CY = ROWS / 2, U = ROWS * 0.052;   // orbit unit

  // name is just for reference; [orbit radius, angular speed, size, r,g,b, hasRing]
  const planets = [
    [3.2, 1.6, 0.55, 190, 180, 170, 0],   // Mercury
    [4.6, 1.15, 0.7, 220, 190, 130, 0],   // Venus
    [6.2, 0.98, 0.75, 90, 150, 255, 0],   // Earth
    [7.8, 0.78, 0.6, 235, 110, 70, 0],    // Mars
    [10.8, 0.43, 1.5, 240, 180, 120, 0],  // Jupiter
    [13.4, 0.32, 1.25, 230, 205, 140, 1], // Saturn
    [15.8, 0.22, 1.0, 150, 225, 235, 0],  // Uranus
    [17.9, 0.18, 0.95, 90, 130, 255, 0],  // Neptune
  ];

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.tilt ??= 0.62; S.rot ??= 0; S.comets ??= [];
    if (I.down) { S.rot += I.dx * 0.012; S.tilt = clamp(S.tilt - I.dy * 0.012, 0.08, 1.45); }
    for (const _ of I.taps) S.comets.push({ a: 16 + Math.random() * 3, e: 0.75, ph: Math.random() * 6.28, t: t0, sp: 0.5 });
    const ct = Math.cos(S.tilt), cr = Math.cos(S.rot), sr = Math.sin(S.rot);
    const proj = (x, y) => { const X = x * cr - y * sr, Y = (x * sr + y * cr) * ct; return [CX + X * U / A, CY + Y * U]; };

    // faint orbit rings
    for (const p of planets) {
      const a = p[0];
      for (let k = 0; k < 90; k++) { const th = k / 90 * 6.283; const [sx, sy] = proj(a * Math.cos(th), a * Math.sin(th)); g.set(sx, sy, '.', 40, 46, 60, -1); }
    }
    // the Sun
    for (let dy = -3; dy <= 3; dy++) for (let dx = -6; dx <= 6; dx++) {
      const d = Math.hypot(dx * A, dy); if (d > 3) continue;
      const v = clamp(1 - d / 3); g.set(CX + dx, CY + dy, d < 1 ? '@' : '*', 255, mix(180, 240, v), mix(40, 160, v), 6 + v);
    }
    // planets with trails
    planets.forEach((p, idx) => {
      const [a, sp, size, R, G, B, ring] = p;
      const base = idx * 0.9;
      for (let tr = 6; tr >= 1; tr--) {                 // motion trail
        const ang = base + (t0 - tr * 0.06) * sp, f = (1 - tr / 8) * 0.8;
        const [sx, sy] = proj(a * Math.cos(ang), a * Math.sin(ang));
        g.set(sx, sy, tr < 3 ? 'o' : '.', R * f, G * f, B * f, 2);
      }
      const ang = base + t0 * sp;
      const [sx, sy] = proj(a * Math.cos(ang), a * Math.sin(ang));
      for (let dy = -Math.ceil(size); dy <= size; dy++) for (let dx = -Math.ceil(size / A); dx <= size / A; dx++) {
        if (Math.hypot(dx * A, dy) > size) continue; g.set(sx + dx, sy + dy, '@', R, G, B, 4);
      }
      if (ring) for (let k = 0; k < 44; k++) { const rth = k / 44 * 6.283; g.set(sx + Math.cos(rth) * size * 2.3 / A, sy + Math.sin(rth) * size * 0.85, '-', 225, 205, 150, 3.5); }
    });
    // comets
    for (const c of S.comets) {
      const age = t0 - c.t; if (age > 14) { c.done = true; continue; }
      const ang = c.ph + age * c.sp;
      const r = c.a * (1 - c.e * c.e) / (1 + c.e * Math.cos(ang));
      const [sx, sy] = proj(r * Math.cos(ang), r * Math.sin(ang));
      // tail points away from the Sun
      for (let k = 0; k < 10; k++) { const [tx, ty] = proj((r + k * 0.5) * Math.cos(ang), (r + k * 0.5) * Math.sin(ang)); const f = 1 - k / 10; g.set(tx, ty, k < 2 ? '@' : '*', 200 * f + 40, 230 * f + 20, 255 * f, 3); }
    }
    S.comets = S.comets.filter((c) => !c.done);
  }

  return { cols: COLS, rows: ROWS, loop: 60, still: 2, frame, weight: 'bold', hint: 'drag to tilt & spin · tap to fling a comet',
    bloom: { strength: 1.3, knee: 0.35, weights: [0.6, 0.9, 0.85, 0.6], exposure: 1.05, spread: 1.2 } };
})());
