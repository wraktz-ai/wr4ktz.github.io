/* "Candles" — a row of candles burning in the dark, their flames guttering and leaning in the
   draught. Move the pointer to blow them sideways; tap to send a gust through. */
ASCII.register('candles', (() => {
  const { clamp, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 76, A = 0.5;
  const NC = 5;
  const CAND = [];
  for (let i = 0; i < NC; i++) CAND.push({ x: COLS * (0.16 + 0.17 * i), h: 26 + ((i * 7) % 5) * 3, col: [[235, 225, 210], [210, 120, 120], [120, 160, 210], [160, 210, 140], [230, 200, 130]][i] });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.gust ??= 0;
    for (const _ of I.taps) S.gust = 1;
    S.gust = Math.max(0, S.gust - Math.min(I.dt, 0.05) * 0.8);
    const wind = (I.over ? (I.nx - 0.5) * 3 : 0) + S.gust * Math.sin(t * 20) * 2 + Math.sin(t * 1.3) * 0.3;
    const floorY = ROWS - 8;
    // table glow pools under each candle
    for (const c of CAND) {
      const fy = floorY - c.h;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const dx = (x - c.x) * A, dy = (y - (fy - 2)); const d = Math.sqrt(dx * dx + dy * dy * 1.6);
        if (d < 16) { const b = (1 - d / 16) * 0.5 * (0.85 + 0.15 * Math.sin(t * 8 + c.x)); if (b > 0.04) g.set(x, y, ramp(0.2 + b), 90 * b + 20, 60 * b + 12, 20 * b, -2); }
      }
    }
    for (const c of CAND) {
      const topY = floorY - c.h;
      // body
      for (let y = topY; y < floorY; y++) for (let dx = -2; dx <= 2; dx++) {
        const X = Math.round(c.x + dx); if (X < 0 || X >= COLS) continue;
        const edge = Math.abs(dx) === 2 ? 0.6 : 1, drip = Math.sin(y * 0.6 + c.x) > 0.9 ? 1.1 : 1;
        g.set(X, y, ramp(0.4 + edge * 0.3), c.col[0] * edge * drip, c.col[1] * edge * drip, c.col[2] * edge * drip, 0);
      }
      // wick
      g.set(Math.round(c.x), topY - 1, ramp(0.5), 60, 50, 45, 1);
      // flame
      const fh = 9 + noise(c.x, t * 3) * 3;
      for (let fy = 0; fy < fh; fy++) {
        const k = fy / fh;                                   // 0 base .. 1 tip
        const lean = wind * k * 2.2 + noise(c.x + 5, t * 4 + fy) * 1.5 - 0.75;
        const halfw = (1 - k) * 2.4 + 0.3;
        for (let dx = -halfw; dx <= halfw; dx++) {
          const X = Math.round(c.x + dx + lean), Y = Math.round(topY - 1 - fy); if (X < 0 || X >= COLS || Y < 0) continue;
          const core = 1 - Math.abs(dx) / (halfw + 0.001);
          let R, G, B;
          if (k < 0.3 && core > 0.6) { R = 180; G = 200; B = 255; }            // hot blue base
          else if (core > 0.55) { R = 255; G = 245; B = 200; }                 // white-hot core
          else if (k < 0.6) { R = 255; G = 200; B = 70; }                      // yellow
          else { R = 240; G = 110; B = 30; }                                   // orange tip
          const v = clamp(0.6 + core * 0.6);
          g.set(X, Y, ramp(0.4 + core * 0.6), R * v, G * v, B * v, 3);
        }
      }
    }
    // table line
    for (let x = 0; x < COLS; x++) g.set(x, floorY, ramp(0.3), 60, 40, 30, 1);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to blow them sideways · tap for a gust',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.6, 0.95, 0.85, 0.6], exposure: 1.12, spread: 1.3 },
  };
})());
