/* "String Lights" — a strand of holiday bulbs drooping across the dark, blinking in chases,
   twinkles and waves. Move to swing the strand; tap to change the pattern. */
ASCII.register('lights', (() => {
  const { clamp, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 170, ROWS = 58, A = 0.5;
  const BULB = [[235, 60, 60], [250, 150, 40], [250, 220, 70], [70, 200, 90], [70, 150, 240], [210, 90, 210]];
  const SP = 11;                                              // spacing between bulbs

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.pat ??= 0;
    for (const _ of I.taps) S.pat = (S.pat + 1) % 3;
    const sway = (I.over ? (I.nx - 0.5) * 8 : 0) + Math.sin(t * 0.8) * 2;
    const wireY = (x) => ROWS * 0.3 + Math.sin(x / COLS * Math.PI * 3 + 0.4) * 9 + 6 * Math.sin(x / COLS * Math.PI) + Math.sin(t) * 0.6;
    // wire
    for (let x = 0; x < COLS; x++) { const y = Math.round(wireY(x)); if (y >= 0 && y < ROWS) g.set(x, y, ramp(0.3), 60, 70, 60, 0); }
    const n = Math.floor(COLS / SP);
    for (let i = 0; i <= n; i++) {
      const bx = 6 + i * SP + sway * (wireY(6 + i * SP) / ROWS), wy = wireY(6 + i * SP), by = wy + 3;
      const col = BULB[i % BULB.length];
      let br;
      if (S.pat === 0) br = ((i - Math.floor(t * 5)) % 4 + 4) % 4 === 0 ? 1.1 : 0.3;      // chase
      else if (S.pat === 1) br = 0.35 + 0.75 * Math.abs(Math.sin(t * 3 + i * 1.3 + h01(i, 1) * 6));  // twinkle
      else br = 0.4 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.5 - i * 0.6));                   // wave
      // cap
      g.set(Math.round(bx), Math.round(wy + 1), ramp(0.4), 120, 120, 120, 1);
      // bulb (teardrop) + glow
      for (let dy = 0; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nd = Math.hypot(dx * A, (dy - 1.3) * 0.9);
        if (nd > 2.1) continue;
        const X = Math.round(bx + dx), Y = Math.round(by + dy); if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
        const core = clamp(1 - nd / 2.1);
        const v = br * (0.5 + core * 0.8);
        const R = col[0] * v + core * br * 120, G = col[1] * v + core * br * 120, B = col[2] * v + core * br * 120;
        g.set(X, Y, ramp(0.3 + clamp(v) * 0.6), R, G, B, 2);
      }
      // soft halo
      for (let dy = -3; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.hypot(dx * A, dy); if (d < 1.8 || d > 4.5) continue;
        const X = Math.round(bx + dx), Y = Math.round(by + 1 + dy); if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
        const b = (1 - (d - 1.8) / 2.7) * br * 0.3; if (b > 0.03) g.set(X, Y, ramp(0.2 + b), col[0] * b, col[1] * b, col[2] * b, 0);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to swing the strand · tap to change the pattern',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.6, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.3 },
  };
})());
