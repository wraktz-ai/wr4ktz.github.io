/* "Snowfall" — snow drifting down in three depth layers on a night wind,
   piling into soft drifts along the ground.
   Move the pointer to send a gust through the storm; tap to shake more loose. */
ASCII.register('snowfall', (() => {
  const { rng, clamp, mix, fbm } = ASCII.util;
  const COLS = 150, ROWS = 72, A = 0.5;
  const r = rng(99);
  const LAYER = [                                        // far → near
    { ch: '·', n: 90, sp: 3, sz: 0.5, br: 0.4, sway: 0.4 },
    { ch: '•', n: 70, sp: 6, sz: 0.8, br: 0.72, sway: 0.8 },
    { ch: '✦', n: 42, sp: 11, sz: 1, br: 1, sway: 1.4 },
  ];
  const mk = (L) => ({ x: r() * COLS, y: r() * ROWS, ph: r() * 6.28, w: 0.5 + r() * 1.2 });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.layers ??= LAYER.map((L) => Array.from({ length: L.n }, () => mk(L)));
    S.drift ??= new Float32Array(COLS);                  // snow piled per column
    S.gust ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.gust = 1.4;
    const windP = I.over ? clamp((I.nx - 0.5) * 3, -1.5, 1.5) * 1.2 : 0;
    const wind = Math.sin(t * 0.5) * 0.7 + windP + S.gust * (r() - 0.3) * 3;
    S.gust = Math.max(0, S.gust - dt * 1.2);

    // sky backdrop with a cold glow near the horizon
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x += 1) {
      const v = (y / ROWS);
      const b = 10 + v * 26;
      if ((x * 7 + y * 13) % 11 === 0) g.setI(y * COLS + x, ASCII.ramp(0.08 + v * 0.05), b * 0.7, b * 0.85, b + 8);
    }

    const groundY = (x) => ROWS - 1 - S.drift[x];
    S.layers.forEach((arr, li) => {
      const L = LAYER[li];
      for (const f of arr) {
        f.y += L.sp * dt * (0.7 + f.w * 0.4);
        f.x += (wind * L.sway + Math.sin(t * 1.3 + f.ph) * 0.3 * L.sway) * dt * 10;
        if (f.x < 0) f.x += COLS; if (f.x >= COLS) f.x -= COLS;
        const gx = Math.min(COLS - 1, Math.max(0, f.x | 0));
        if (f.y >= groundY(gx)) {                         // settle onto the drift
          if (li > 0 && S.drift[gx] < ROWS * 0.4) { S.drift[gx] += L.sz * 0.5; smoothDrift(S.drift, gx); }
          f.y = -1; f.x = r() * COLS; f.ph = r() * 6.28;
          continue;
        }
        const br = L.br * (0.8 + 0.2 * Math.sin(t * 3 + f.ph));
        g.set(f.x, f.y, L.ch, 210 * br + 40, 225 * br + 40, 255 * br + 20, li);
      }
    });
    // the drifts themselves
    for (let x = 0; x < COLS; x++) {
      const h = S.drift[x]; if (h < 0.5) continue;
      for (let k = 0; k <= h; k++) {
        const y = ROWS - 1 - k; const top = k > h - 1.2;
        const b = top ? 1 : 0.55 + 0.3 * (1 - k / Math.max(1, h));
        g.set(x, y, top ? '▀' : '█', 200 * b + 40, 215 * b + 40, 245 * b + 10, 5);
      }
    }
  }
  function smoothDrift(d, x) {                            // let piles slump toward neighbours
    const l = (x - 1 + d.length) % d.length, rr = (x + 1) % d.length;
    if (d[x] - d[l] > 2) { d[x] -= 0.6; d[l] += 0.6; }
    if (d[x] - d[rr] > 2) { d[x] -= 0.6; d[rr] += 0.6; }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 6, sim: true, frame, weight: 'bold',
    hint: 'move to blow the snow · tap to shake it loose',
    bloom: { strength: 1.0, knee: 0.4, weights: [0.6, 0.8, 0.6, 0.4], exposure: 1.0, spread: 1.1 },
  };
})());
