/* "Snow Globe" — a little pine stands in a glass dome while the snow settles around it. Tap to
   shake it up; move the pointer to stir the flurry. */
ASCII.register('snow-globe', (() => {
  const { rng, clamp, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 110, ROWS = 94, A = 0.5;
  const CX = COLS / 2, GY = ROWS * 0.44, RG = 36, NS = 150;
  const r = rng(8);
  const inside = (x, y) => { const dx = (x - CX) * A, dy = y - GY; return dx * dx + dy * dy < RG * RG; };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.sn) { S.sn = []; for (let i = 0; i < NS; i++) S.sn.push({ x: CX + (r() - 0.5) * RG * 1.8, y: GY + (r() - 0.5) * RG * 1.7, vx: 0, vy: 0.2 + r() * 0.3, s: r() }); S.shake = 0; }
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) { S.shake = 1; for (const p of S.sn) { p.vy = -(0.5 + r() * 2); p.vx = (r() - 0.5) * 3; } }
    S.shake = Math.max(0, S.shake - dt * 0.6);
    const groundY = GY + RG * 0.62;
    // glass dome glow
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const dx = (x - CX) * A, dy = y - GY, d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(d - RG) < 1.1) g.set(x, y, ramp(0.35), 120, 150, 180, -2);   // rim
    }
    // interior background (night sky inside)
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!inside(x, y)) continue;
      const sky = clamp(0.1 + (GY + RG - y) / (RG * 2) * 0.25);
      g.set(x, y, ramp(sky * 0.6), 20 + sky * 40, 26 + sky * 44, 44 + sky * 60, -3);
    }
    // snowy ground
    for (let x = 0; x < COLS; x++) for (let y = Math.floor(groundY); y < ROWS; y++) if (inside(x, y)) { const b = 0.7 + h01(x, y) * 0.2; g.set(x, y, ramp(0.5 + b * 0.4), 210 * b, 220 * b, 240 * b, 0); }
    // pine tree
    const tx = CX, ty0 = groundY - 2;
    for (let tier = 0; tier < 3; tier++) {
      const topy = ty0 - 8 - tier * 7, h = 9, w = 11 - tier * 1.5;
      for (let yy = 0; yy <= h; yy++) { const ww = w * (yy / h); for (let xx = -ww; xx <= ww; xx++) { const X = Math.round(tx + xx), Y = topy + yy; if (inside(X, Y)) { const sh = 0.55 + h01(X, Y) * 0.35; g.set(X, Y, ramp(0.4 + sh * 0.4), 24 * sh, 120 * sh, 48 * sh, 1); } } }
    }
    for (let yy = 0; yy < 4; yy++) for (let xx = -1; xx <= 1; xx++) g.set(Math.round(tx + xx), ty0 - yy, ramp(0.5), 90, 60, 30, 1);  // trunk
    g.set(tx, ty0 - 8 - 2 * 7 - 9, '✦', 255, 230, 120, 2);   // star
    // snow particles
    for (const p of S.sn) {
      p.vy += 2.2 * dt; if (I.over) { const dx = (p.x - I.x) * A, dy = p.y - I.y, dd = dx * dx + dy * dy; if (dd < 90) { p.vx += (dx) * 0.02; p.vy -= 0.4; } }
      p.vx += Math.sin(t * 2 + p.s * 10) * 0.6 * dt; p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy = clamp(p.vy, -4, 2.2);
      if (!inside(p.x, p.y) || p.y > groundY) { p.x = CX + (r() - 0.5) * RG * 1.6; p.y = GY - RG * 0.8; p.vx = 0; p.vy = 0.2 + r() * 0.3; }
      const b = 0.6 + p.s * 0.4; g.set(Math.round(p.x), Math.round(p.y), p.s > 0.6 ? '*' : '·', 240 * b, 245 * b, 255, 3);
    }
    // base
    for (let y = Math.floor(GY + RG * 0.9); y < ROWS; y++) { const ww = (RG * 0.7) * (1 + (y - (GY + RG * 0.9)) * 0.05); for (let x = Math.round(CX - ww); x <= CX + ww; x++) { if (x < 0 || x >= COLS) continue; const b = 0.5 + ((y) % 2) * 0.1; g.set(x, y, ramp(0.45), 110 * b, 70 * b, 40 * b, 4); } }
    // glass highlight
    for (let a = 2.3; a < 3.2; a += 0.05) { const X = Math.round(CX + Math.cos(a) * (RG - 2) / A), Y = Math.round(GY + Math.sin(a) * (RG - 2)); if (X >= 0 && X < COLS && Y >= 0) g.set(X, Y, ramp(0.5), 220, 235, 255, 5); }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'tap to shake · move to stir the snow',
    bloom: { strength: 1.0, knee: 0.42, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 },
  };
})());
