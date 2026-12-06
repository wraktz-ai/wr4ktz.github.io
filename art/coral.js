/* "Coral" — a Gray–Scott reaction–diffusion, two chemicals feeding and killing each other until
   they grow coral, maze and cell-division patterns on their own. Drag to paint in more; tap to
   switch the recipe and reseed. */
ASCII.register('coral', (() => {
  const { rng, clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 74, A = 0.5, N = COLS * ROWS;
  const r = rng(13);
  const RECIPES = [
    { f: 0.0545, k: 0.062, hue: 0.2, name: 'coral' },   // warm branching coral
    { f: 0.0367, k: 0.0649, hue: 4.4, name: 'mitosis' },// dividing cells
    { f: 0.029, k: 0.057, hue: 2.6, name: 'maze' },     // maze
    { f: 0.025, k: 0.06, hue: 3.6, name: 'spots' },     // bubbles
  ];

  function seed(S) {
    S.A = new Float32Array(N).fill(1); S.B = new Float32Array(N);
    for (let s = 0; s < 14; s++) {
      const cx = (r() * COLS) | 0, cy = (r() * ROWS) | 0, rad = 2 + (r() * 4 | 0);
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        const i = ((cy + y + ROWS) % ROWS) * COLS + ((cx + x + COLS) % COLS);
        S.B[i] = 1; S.A[i] = 0.2;
      }
    }
  }
  function step(S, rec) {
    const A = S.A, B = S.B, nA = S.nA, nB = S.nB, Da = 1.0, Db = 0.5, f = rec.f, k = rec.k;
    for (let y = 0; y < ROWS; y++) {
      const yu = ((y - 1 + ROWS) % ROWS) * COLS, yd = ((y + 1) % ROWS) * COLS, yc = y * COLS;
      for (let x = 0; x < COLS; x++) {
        const xl = (x - 1 + COLS) % COLS, xr = (x + 1) % COLS, c = yc + x;
        const a = A[c], b = B[c];
        const lapA = (A[yu + x] + A[yd + x] + A[yc + xl] + A[yc + xr]) * 0.2 + (A[yu + xl] + A[yu + xr] + A[yd + xl] + A[yd + xr]) * 0.05 - a;
        const lapB = (B[yu + x] + B[yd + x] + B[yc + xl] + B[yc + xr]) * 0.2 + (B[yu + xl] + B[yu + xr] + B[yd + xl] + B[yd + xr]) * 0.05 - b;
        const abb = a * b * b;
        nA[c] = clamp(a + (Da * lapA - abb + f * (1 - a)), 0, 1);
        nB[c] = clamp(b + (Db * lapB + abb - (k + f) * b), 0, 1);
      }
    }
    S.A = nA; S.B = nB; S.nA = A; S.nB = B;
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.A) { S.rec = 0; seed(S); S.nA = new Float32Array(N); S.nB = new Float32Array(N); for (let i = 0; i < 500; i++) step(S, RECIPES[0]); }
    for (const _ of I.taps) { S.rec = (S.rec + 1) % RECIPES.length; seed(S); for (let i = 0; i < 420; i++) step(S, RECIPES[S.rec]); }
    const rec = RECIPES[S.rec];
    if (I.over && I.down) {                                   // paint chemical B under the pointer
      const px = I.x | 0, py = I.y | 0;
      for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) { const i = ((py + y + ROWS) % ROWS) * COLS + ((px + x + COLS) % COLS); S.B[i] = 1; S.A[i] = 0.1; }
    }
    for (let s = 0; s < 6; s++) step(S, rec);                  // advance the reaction
    const B = S.B, hue = rec.hue;
    for (let i = 0; i < N; i++) {
      const b = B[i]; if (b < 0.04) continue;
      const v = clamp(b * 2.3);
      const h = hue + b * 2.4;
      const R = (0.5 + 0.5 * Math.sin(h)) * 255, G = (0.5 + 0.5 * Math.sin(h + 2.1)) * 255, Bc = (0.5 + 0.5 * Math.sin(h + 4.2)) * 255;
      g.setI(i, ramp(0.25 + v * 0.75), R * v + 10, G * v + 10, Bc * v + 14);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'drag to paint · tap to switch the recipe',
    bloom: { strength: 1.0, knee: 0.42, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.05 },
  };
})());
