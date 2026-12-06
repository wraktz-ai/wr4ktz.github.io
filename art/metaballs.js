/* "Metaballs" — soft blobs of energy that bulge and merge like lava in a lamp, the classic
   demoscene goo. Move to drag a blob along with you; tap to shake them up. */
ASCII.register('metaballs', (() => {
  const { rng, clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 86, A = 0.5, NB = 7;

  function make(seed) {
    const r = rng(seed), b = [];
    for (let i = 0; i < NB; i++) b.push({ ph: r() * 6.28, sx: 0.3 + r() * 0.5, sy: 0.3 + r() * 0.5, ax: 0.2 + r() * 0.26, ay: 0.2 + r() * 0.26, rad: 7 + r() * 7 });
    return b;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.b ??= make(5); S.seed ??= 5;
    for (const _ of I.taps) { S.seed = (S.seed * 1103515245 + 12345) & 0x7fffffff; S.b = make(S.seed); }
    const b = S.b;
    const P = b.map((o, i) => [(0.5 + Math.cos(t * o.sx + o.ph) * o.ax) * COLS, (0.5 + Math.sin(t * o.sy + o.ph * 1.3) * o.ay) * ROWS, o.rad * o.rad]);
    if (I.over) { P[0][0] = I.x; P[0][1] = I.y; P[0][2] = 150; }   // first blob follows the pointer
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        let f = 0;
        for (let i = 0; i < NB; i++) { const dx = (x - P[i][0]) * A, dy = y - P[i][1]; f += P[i][2] / (dx * dx + dy * dy + 1); }
        if (f < 0.35) continue;
        const v = clamp((f - 0.35) * 0.9 + (Math.abs(f - 1) < 0.25 ? 0.5 : 0));   // bright rim near the surface
        const hue = f * 0.7 + t * 0.3;
        const R = (0.5 + 0.5 * Math.sin(hue)) * 255, G = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, B = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
        g.setI(y * COLS + x, ramp(0.2 + clamp(v) * 0.8), R * v + 8, G * v + 8, B * v + 12);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'move to drag a blob · tap to shake them up',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.6, 0.95, 0.85, 0.6], exposure: 1.1, spread: 1.3 },
  };
})());
