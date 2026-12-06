/* "Meadow" — a sunlit field of swaying grass and wildflowers under drifting clouds,
   with butterflies flitting above the blades.
   Move the pointer to part the grass and lead the butterflies; tap to release a puff of pollen. */
ASCII.register('meadow', (() => {
  const { rng, clamp, mix, fbm, noise } = ASCII.util;
  const COLS = 160, ROWS = 72, A = 0.5;
  const r = rng(404);
  const HZ = Math.round(ROWS * 0.4);
  const FLO = [[255, 90, 120], [255, 220, 90], [200, 120, 255], [255, 150, 200], [255, 255, 255]];
  const flowers = Array.from({ length: 46 }, () => ({ x: r() * COLS, row: HZ + 2 + r() * (ROWS - HZ - 3), h: 3 + r() * 5, c: FLO[(r() * FLO.length) | 0] }));
  const BF = [[255, 140, 60], [120, 180, 255], [255, 240, 120], [240, 120, 220]];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.bf ??= Array.from({ length: 5 }, (i) => ({ x: r() * COLS, y: 10 + r() * (HZ + 10), a: r() * 6.28, c: BF[(r() * BF.length) | 0], ph: r() * 6.28 }));
    S.puff ??= [];
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) for (let i = 0; i < 16; i++) S.puff.push({ x: tp.x, y: tp.y, vx: (r() - 0.5) * 10, vy: -2 - r() * 6, life: 1 });
    const wind = Math.sin(t * 0.8) * 0.6 + 0.4;

    // sky + sun + clouds
    for (let y = 0; y < HZ; y++) { const sky = y / HZ; for (let x = 0; x < COLS; x++) {
      const dsun = Math.hypot((x - COLS * 0.2) * A, y - 6); const glow = clamp(1 - dsun / 24), disk = dsun < 5;
      const cloud = clamp((fbm(x * 0.04 + t * 0.05, y * 0.1, 3) - 0.5) * 3) * sky;
      let R = mix(90, 150, sky) + glow * glow * 180 + cloud * 110, G = mix(150, 200, sky) + glow * glow * 150 + cloud * 110, B = mix(230, 245, sky) + glow * 60 + cloud * 110;
      if (disk) { R = 255; G = 250; B = 210; }
      g.setI(y * COLS + x, ASCII.ramp(clamp((R + G + B) / 760)), R, G, B);
    } }
    // rolling hills
    for (let x = 0; x < COLS; x++) { const hy = HZ + Math.sin(x * 0.04 + 1) * 2 + 1; for (let y = hy | 0; y < HZ + 3; y++) g.setI(y * COLS + x, ASCII.gi('▓'), 40, 110, 50); }
    // green ground receding to the hills, so grass sits on a field not a void
    for (let y = HZ + 2; y < ROWS; y++) { const d = (y - HZ) / (ROWS - HZ); for (let x = 0; x < COLS; x++) { const n = fbm(x * 0.12, y * 0.22, 2); const gr = mix(70, 120, d) * (0.7 + n * 0.4); g.setI(y * COLS + x, ASCII.ramp(0.3 + d * 0.3 + n * 0.1), 22 + n * 18, gr, 30 + n * 12); } }

    // grass field — blades sway, bend away from the pointer
    for (let x = 0; x < COLS; x++) {
      const base = ROWS - 1;
      const tall = 11 + noise(x * 0.25, 3) * 15;          // an even carpet, 11–26 tall
      let bend = Math.sin(t * 1.4 + x * 0.12) * wind * 1.4;
      if (I.over && Math.abs(x - I.x) < 14) bend += Math.sign(x - I.x) * clamp(1 - Math.abs(x - I.x) / 14) * 6 * (I.y > HZ ? 1 : 0.3);
      for (let k = 0; k < tall; k++) {
        const f = k / tall, y = base - k, bx = x + bend * f * f;
        const lit = 0.72 + 0.28 * f;
        g.set(bx, y, k > tall - 2 ? (bend > 0 ? '/' : '\\') : '|', 30 * lit, (120 + f * 125) * lit, 52 * lit, 3 + f);
      }
    }
    // flowers on stems
    for (const fl of flowers) {
      const bend = Math.sin(t * 1.4 + fl.x * 0.12) * wind * 1.4 + (I.over && Math.abs(fl.x - I.x) < 14 ? Math.sign(fl.x - I.x) * clamp(1 - Math.abs(fl.x - I.x) / 14) * 6 : 0);
      const topx = fl.x + bend, topy = fl.row - fl.h;
      for (let k = 0; k < fl.h; k++) g.set(fl.x + bend * (k / fl.h) * (k / fl.h), fl.row - k, '|', 30, 120, 40, 4);
      g.set(topx, topy, '✦', fl.c[0], fl.c[1], fl.c[2], 6);
      g.set(topx, topy, '●', fl.c[0], fl.c[1], fl.c[2], 5);
      g.set(topx, topy + 0.0, '·', 255, 230, 120, 7);      // bright center
    }
    // butterflies flutter and chase the pointer
    for (const b of S.bf) {
      b.a += (noise(b.x * 0.05 + t * 0.4, b.y * 0.05) - 0.5) * 3 * dt * 7;
      let vx = Math.cos(b.a) * 9, vy = Math.sin(b.a) * 6 + Math.sin(t * 8 + b.ph) * 3;
      if (I.over) { const dx = I.x - b.x, dy = I.y - b.y, d = Math.hypot(dx, dy) + 1e-3; const pull = clamp(1 - d / 70) * 7; vx += dx / d * pull; vy += dy / d * pull; }
      b.x += vx * dt; b.y += vy * dt;
      if (b.x < 0) b.x += COLS; if (b.x >= COLS) b.x -= COLS; if (b.y < 4) b.y = 4; if (b.y > ROWS - 6) b.y = ROWS - 6;
      const flap = Math.sin(t * 16 + b.ph) > 0;
      g.set(b.x, b.y, '●', b.c[0], b.c[1], b.c[2], 8);
      g.set(b.x - 1, b.y, flap ? '◄' : '<', b.c[0], b.c[1], b.c[2], 8);
      g.set(b.x + 1, b.y, flap ? '►' : '>', b.c[0], b.c[1], b.c[2], 8);
    }
    // pollen puffs
    for (const p of S.puff) { p.vy += 4 * dt; p.vx *= 0.97; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.6; if (p.life <= 0) { p.done = true; continue; } g.set(p.x, p.y, '·', 255, 240 * p.life + 10, 120 * p.life, 7); }
    S.puff = S.puff.filter((p) => !p.done);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2.5, sim: true, frame, weight: 'bold',
    hint: 'move to part the grass · tap for a puff of pollen',
    bloom: { strength: 1.1, knee: 0.4, weights: [0.6, 0.85, 0.75, 0.55], exposure: 1.05, spread: 1.2 },
  };
})());
