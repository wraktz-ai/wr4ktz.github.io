/* "Garland" — a wide string of holiday bulbs for the page's top edge. Decoration piece,
   not in the gallery: a gently drooping wire with evenly spaced glowing teardrop bulbs that
   twinkle slowly. Move the pointer over it to sway the strand. */
ASCII.register('garland', (() => {
  const { clamp, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 400, ROWS = 12, A = 0.5;
  const BULB = [[235, 70, 70], [250, 160, 50], [250, 220, 85], [80, 205, 110], [85, 160, 245], [210, 100, 210]];
  const SP = 17;                                             // spacing between bulbs

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    const sway = (I.over ? (I.nx - 0.5) * 2.4 : 0) + Math.sin(t * 0.7) * 0.6;
    const wireY = (x) => 2.1 + 1.3 * Math.sin(x / COLS * Math.PI * 6 + 0.3) + 0.6 * Math.sin(t * 0.8 + x * 0.02);
    // wire
    for (let x = 0; x < COLS; x++) { const y = Math.round(wireY(x)); if (y >= 0 && y < ROWS) g.set(x, y, ramp(0.28), 58, 70, 58, 0); }
    const n = Math.floor(COLS / SP);
    for (let i = 0; i <= n; i++) {
      const cx = 8 + i * SP, wy = wireY(cx);
      const bx = cx + sway * (0.6 + 0.4 * (wy / ROWS)), by = wy + 4;
      const col = BULB[i % BULB.length];
      const br = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 1.9 + i * 0.9 + h01(i, 1) * 6));   // slow twinkle
      // cap + short dangle
      g.set(Math.round(bx), Math.round(wy + 1), ramp(0.42), 120, 120, 120, 1);
      g.set(Math.round(bx), Math.round(wy + 2), ramp(0.3), 92, 96, 92, 1);
      // teardrop bulb + core
      for (let dy = 0; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nd = Math.hypot(dx * A, (dy - 1.3) * 0.85); if (nd > 2) continue;
        const X = Math.round(bx + dx), Y = Math.round(by + dy); if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
        const core = clamp(1 - nd / 2), v = br * (0.5 + core * 0.85);
        g.set(X, Y, ramp(0.3 + clamp(v) * 0.6), col[0] * v + core * br * 120, col[1] * v + core * br * 120, col[2] * v + core * br * 120, 2);
      }
      // soft halo
      for (let dy = -2; dy <= 4; dy++) for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx * A, dy); if (d < 1.4 || d > 3.4) continue;
        const X = Math.round(bx + dx), Y = Math.round(by + 1 + dy); if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
        const b = (1 - (d - 1.4) / 2) * br * 0.26; if (b > 0.03) g.set(X, Y, ramp(0.2 + b), col[0] * b, col[1] * b, col[2] * b, 0);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to sway the strand',
    bloom: { strength: 1.15, knee: 0.34, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.06, spread: 1.2 },
  };
})());
