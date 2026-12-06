/* "Baubles" — glossy ornaments hang from a sprig of pine, swinging gently and glinting. Move to
   sway them; tap to give them a push. */
ASCII.register('baubles', (() => {
  const { clamp, rng, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 82, A = 0.5;
  const r = rng(6), NB = 6, TOPY = 9;
  const B = [];
  for (let i = 0; i < NB; i++) B.push({ ax: COLS * (0.12 + 0.152 * i), len: 20 + (i % 3) * 10, ph: r() * 6.28, w: 0.8 + r() * 0.5, rad: 6 + (i % 2) * 2, col: [[230, 60, 70], [240, 200, 80], [70, 180, 120], [80, 150, 240], [210, 110, 200], [240, 140, 60]][i] });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.push ??= 0;
    for (const _ of I.taps) S.push = 1;
    S.push = Math.max(0, S.push - Math.min(I.dt, 0.05) * 0.5);
    const drive = (I.over ? (I.nx - 0.5) * 1.6 : 0);
    // pine sprig along the top
    for (let x = 0; x < COLS; x++) {
      const yy = TOPY + Math.round(Math.sin(x * 0.3) * 1.2);
      g.set(x, yy, ramp(0.4), 30, 90, 45, 0);
      if (h01(x, 3) > 0.5) g.set(x, yy - 1, ramp(0.45), 36, 110, 52, 0);
      if (h01(x, 7) > 0.7) g.set(x, yy + 1, ramp(0.4), 24, 80, 40, 0);
    }
    for (const b of B) {
      const ang = (Math.sin(t * b.w + b.ph) * (0.18 + S.push * 0.35) + drive * 0.3);
      const bx = b.ax + Math.sin(ang) * b.len, by = TOPY + Math.cos(ang) * b.len;
      // string
      const steps = 10; for (let s = 1; s <= steps; s++) { const X = Math.round(b.ax + (bx - b.ax) * s / steps), Y = Math.round(TOPY + (by - TOPY) * s / steps); g.set(X, Y, ramp(0.3), 120, 120, 110, 1); }
      // cap
      g.set(Math.round(bx), Math.round(by - b.rad), ramp(0.5), 220, 190, 90, 2);
      // glossy sphere
      for (let dy = -b.rad; dy <= b.rad; dy++) for (let dx = -b.rad / A; dx <= b.rad / A; dx++) {
        const px = dx * A, nd = Math.hypot(px, dy) / b.rad; if (nd > 1) continue;
        const X = Math.round(bx + dx), Y = Math.round(by + dy); if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
        const shade = Math.sqrt(1 - nd * nd);                  // sphere normal.z
        const hlx = px + b.rad * 0.35, hly = dy + b.rad * 0.35, hl = clamp(1 - Math.hypot(hlx, hly) / (b.rad * 0.6));
        const v = 0.3 + shade * 0.7;
        const R = clamp(b.col[0] * v + hl * 220, 0, 255), G = clamp(b.col[1] * v + hl * 220, 0, 255), Bc = clamp(b.col[2] * v + hl * 220, 0, 255);
        g.set(X, Y, ramp(0.35 + v * 0.6 + hl * 0.4), R, G, Bc, 3);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to sway them · tap to give a push',
    bloom: { strength: 1.2, knee: 0.36, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.08, spread: 1.25 },
  };
})());
