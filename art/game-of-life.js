/* "Life" — Conway's Game of Life, running live.
   Drag to paint new cells; tap to drop a glider. When it burns out or stalls, it quietly reseeds itself.
   Cells are tinted by how long they've survived. */
ASCII.register('game-of-life', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 120, ROWS = 64, A = 0.5, LOOP = 1e9, STEP = 1 / 11;   // ~11 generations/sec
  const N = COLS * ROWS;
  const r = rng(1337);

  function reseed(a, age) { for (let i = 0; i < N; i++) { a[i] = r() < 0.16 ? 1 : 0; age[i] = a[i]; } }

  function glider(a, age, cx, cy) {
    const pts = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]];
    for (const [dx, dy] of pts) { const x = (cx + dx + COLS) % COLS, y = (cy + dy + ROWS) % ROWS; a[y * COLS + x] = 1; age[y * COLS + x] = 1; }
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    let a = S.a, age = S.age;
    if (!a) { a = S.a = new Uint8Array(N); age = S.age = new Float32Array(N); S.b = new Uint8Array(N); S.last = -9; S.pop = 0; S.stale = 0; reseed(a, age); }

    // paint under a drag
    if (I.down && I.x >= 0) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = (I.x | 0) + dx, y = (I.y | 0) + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS) { a[y * COLS + x] = 1; age[y * COLS + x] = Math.max(age[y * COLS + x], 1); }
      }
    }
    for (const tp of I.taps) glider(a, age, (tp.x | 0) - 1, (tp.y | 0) - 1);

    // step the simulation on its own clock, not every frame
    if (t - S.last >= STEP) {
      S.last = t;
      const b = S.b;
      let pop = 0;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = (x + dx + COLS) % COLS, yy = (y + dy + ROWS) % ROWS;
          n += a[yy * COLS + xx];
        }
        const i = y * COLS + x, alive = a[i];
        const live = alive ? (n === 2 || n === 3) : (n === 3);
        b[i] = live ? 1 : 0;
        if (live) { age[i] = alive ? Math.min(age[i] + 1, 120) : 1; pop++; } else age[i] = 0;
      }
      S.a = b; S.b = a; a = b;   // swap the double buffer
      if (Math.abs(pop - S.pop) < 2) S.stale++; else S.stale = 0;   // detect still lifes / oscillators
      S.pop = pop;
      if (pop < COLS * ROWS * 0.01 || S.stale > 70) { reseed(a, age); S.stale = 0; }
    }

    for (let i = 0; i < N; i++) {
      if (!a[i]) continue;
      const x = i % COLS, y = (i / COLS) | 0;
      const life = clamp(age[i] / 26);
      // fresh cells electric green, old survivors cooling to cyan/white
      const R = mix(120, 200, life);
      const G = 255;
      const B = mix(90, 255, life);
      const ch = age[i] <= 1 ? '#' : life > 0.8 ? '@' : life > 0.4 ? '*' : '+';
      g.set(x, y, ch, R, G, B, 0);
    }
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 2, sim: true, frame, weight: 'bold', hint: 'drag to paint cells · tap to drop a glider',
    bloom: { strength: 1.0, knee: 0.4, weights: [0.6, 0.7, 0.6, 0.4], exposure: 1.0, spread: 1.0 } };
})());
