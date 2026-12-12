/* "Waterfall" — a sheet of water falling over a dark cliff, breaking into spray and mist, pooling
   and rippling at the base. Drag to widen or narrow the flow; tap to drop a boulder-splash. */
ASCII.register('waterfall', (() => {
  const { clamp, mix, h01, noise, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 96, ROWS = 56;
  const LIP = 10, POOL = ROWS - 9;

  function init(S) { S.t = 0; S.width = 0.5; S.drops = []; S.splashes = []; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.width = mix(S.width, I.down ? clamp(0.25 + Math.abs(I.nx - 0.5) * 1.6) : 0.5, clamp(dt * 3));
    if (I.taps.length) S.splashes.push({ x: I.x || COLS / 2, r: 0, p: 1 });

    const cx = COLS / 2, half = COLS * 0.34 * S.width;
    const x0 = cx - half, x1 = cx + half;

    // cliff / rock on the sides
    for (let y = 0; y < POOL; y++) for (let x = 0; x < COLS; x++) {
      const edge = x < x0 - 2 || x > x1 + 2;
      if (edge && y < POOL) {
        const n = fbm(x * 0.12, y * 0.12 + 3);
        if (n > 0.46) g.set(x, y, n > 0.62 ? '#' : ramp(0.4 + n * 0.3), 24 + n * 30, 30 + n * 34, 40 + n * 30, 1);
      }
    }

    // the falling sheet
    for (let y = LIP; y < POOL; y++) {
      const fall = (y - LIP) / (POOL - LIP);
      const spread = 1 + fall * 0.35;                         // fans out a touch as it drops
      const lx = cx - half * spread, rx = cx + half * spread;
      for (let x = Math.floor(lx); x <= Math.ceil(rx); x++) {
        // vertical streaks scrolling downward fast
        const streak = noise(x * 0.8, y * 0.25 - T * 9);
        const col = 0.4 + 0.6 * Math.sin(x * 0.7 + Math.sin(x) * 2);
        let v = clamp((0.3 + 0.7 * streak) * col);
        const edgeFade = clamp(1 - (Math.abs((x - cx)) / (half * spread)) ** 3);
        v *= edgeFade;
        if (v < 0.12) continue;
        const w = clamp((v - 0.5) * 2);                        // white foam highlights
        const ch = v > 0.72 ? '|' : ramp(clamp(0.25 + v * 0.7));
        g.set(x, y, ch, mix(90, 235, w), mix(170, 245, w), mix(230, 255, w), 4);
      }
    }
    // lip foam
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++)
      if (h01(x, (T * 6 | 0)) > 0.3) g.set(x, LIP, '~', 210, 235, 255, 6);

    // mist at the base
    for (let i = 0; i < 70; i++) {
      const a = h01(i, 11), b = h01(i, 23);
      const x = cx + (a - 0.5) * half * 3.2, y = POOL - 6 + b * 8 - ((T * 4 + i) % 10);
      if (y > 2 && h01(i, (T * 3 | 0)) > 0.5) g.set(x, y, '.', 140, 170, 200, 3);
    }

    // pool with ripples
    for (let y = POOL; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = y - POOL;
      const rip = Math.sin(x * 0.4 - T * 4 + d) * Math.sin(x * 0.17 + T * 2);
      let v = 0.3 + 0.25 * rip + 0.3 * (1 - d / (ROWS - POOL));
      // splash rings
      for (const s of S.splashes) { const dr = Math.abs(Math.hypot((x - s.x) / 2, (y - POOL)) - s.r); if (dr < 1.2) v += s.p * (1.2 - dr); }
      v = clamp(v);
      g.set(x, y, v > 0.6 ? '~' : ramp(0.3 + v * 0.5), mix(20, 150, v), mix(60, 200, v), mix(90, 240, v), 2);
    }
    S.splashes = S.splashes.filter((s) => { s.r += dt * 26; s.p -= dt * 0.8; return s.p > 0; });
  }

  return { cols: COLS, rows: ROWS, still: 2.2, sim: true, frame, weight: 'bold',
    hint: 'drag to shape the flow · tap to splash',
    bloom: { strength: 1.25, knee: 0.38, weights: [0.6, 1.0, 0.85, 0.5], exposure: 1.06, spread: 1.15 } };
})());
