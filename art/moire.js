/* "Moiré" — two fine patterns slide across each other and interfere, throwing up the rippling
   ghost-bands you see through layered mesh. Move to push one pattern around; tap to change them. */
ASCII.register('moire', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 72, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2;
  const MODES = 3;   // 0 rings, 1 lines, 2 grid

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.mode ??= 0;
    for (const _ of I.taps) S.mode = (S.mode + 1) % MODES;
    const m = S.mode;
    // two moving centres / phases
    let ax = CX + Math.cos(t * 0.31) * COLS * 0.2, ay = CY + Math.sin(t * 0.27) * ROWS * 0.22;
    const bx = CX + Math.cos(t * 0.23 + 2) * COLS * 0.22, by = CY + Math.sin(t * 0.35 + 1) * ROWS * 0.2;
    if (I.over) { ax = I.nx * COLS; ay = I.ny * ROWS; }
    const f1 = 0.55 + 0.1 * Math.sin(t * 0.3), f2 = 0.62 + 0.1 * Math.cos(t * 0.22);
    const ang = t * 0.12;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const dxa = (x - ax) * A, dya = y - ay, dxb = (x - bx) * A, dyb = y - by;
        let p1, p2;
        if (m === 0) { p1 = Math.sin(Math.hypot(dxa, dya) * f1); p2 = Math.sin(Math.hypot(dxb, dyb) * f2); }
        else if (m === 1) { p1 = Math.sin((dxa * Math.cos(ang) + dya * Math.sin(ang)) * f1); p2 = Math.sin((dxb * Math.cos(-ang) + dyb * Math.sin(-ang)) * f2); }
        else { p1 = Math.sin(dxa * f1) * Math.sin(dya * f1); p2 = Math.sin(dxb * f2) * Math.sin(dyb * f2); }
        const inter = (p1 * p2 + 1) / 2;            // interference 0..1
        const v = clamp(Math.pow(inter, 1.4) * 1.15);
        if (v < 0.08) continue;
        const hue = inter * 3.0 + t * 0.5 + (m === 2 ? (x + y) * 0.02 : 0);
        const R = (0.5 + 0.5 * Math.sin(hue)) * 255;
        const G = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255;
        const B = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
        g.set(x, y, ramp(0.15 + v), R * v, G * v, B * v, 0);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to push one pattern · tap to change them',
    bloom: { strength: 1.15, knee: 0.38, weights: [0.55, 0.85, 0.75, 0.55], exposure: 1.05, spread: 1.2 },
  };
})());
