/* "Bounce" — the wordmark ricochets around the screen like the old standby screensaver, flipping
   colour on every wall and flaring when it nails a corner. Move to shove it; tap to kick it off. */
ASCII.register('bounce', (() => {
  const { clamp, rng } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 76, A = 0.5;
  const FONT = {
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '01010'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  };
  const WORD = 'WR4KTZ', SCALE = 2, GAP = 1;
  const LW = 5 * SCALE + GAP, LOGOW = WORD.length * LW - GAP, LOGOH = 7 * SCALE;  // in cells (x counted in grid cells, pre-A)
  const r = rng(4);
  // precompute lit cells of the logo (local coords, cell units)
  const CELLS = [];
  WORD.split('').forEach((ch, li) => { for (let cy = 0; cy < 7; cy++) for (let cx = 0; cx < 5; cx++) if (FONT[ch][cy][cx] === '1') for (let sy = 0; sy < SCALE; sy++) for (let sx = 0; sx < SCALE; sx++) CELLS.push([li * LW + cx * SCALE + sx, cy * SCALE + sy]); });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    const maxX = COLS - LOGOW, maxY = ROWS - LOGOH;
    if (S.x == null) { S.x = r() * maxX; S.y = r() * maxY; S.vx = 22; S.vy = 15; S.hue = 0; S.flash = 0; S.trail = []; }
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) { S.vx = (r() < 0.5 ? -1 : 1) * (18 + r() * 22); S.vy = (r() < 0.5 ? -1 : 1) * (12 + r() * 16); S.hue += 1.3; S.flash = 1; }
    if (I.over && I.down) { S.x = clamp(I.x - LOGOW / 2, 0, maxX); S.y = clamp(I.y - LOGOH / 2, 0, maxY); }
    else { S.x += S.vx * dt; S.y += S.vy * dt; }
    let hitX = false, hitY = false;
    if (S.x <= 0) { S.x = 0; S.vx = Math.abs(S.vx); hitX = true; } else if (S.x >= maxX) { S.x = maxX; S.vx = -Math.abs(S.vx); hitX = true; }
    if (S.y <= 0) { S.y = 0; S.vy = Math.abs(S.vy); hitY = true; } else if (S.y >= maxY) { S.y = maxY; S.vy = -Math.abs(S.vy); hitY = true; }
    if (hitX || hitY) S.hue += 0.7;
    if (hitX && hitY) S.flash = 1;                             // corner hit!
    S.flash = Math.max(0, S.flash - dt * 2);
    // motion ghosts
    S.trail.unshift([S.x, S.y]); if (S.trail.length > 4) S.trail.pop();
    const hue = S.hue;
    const R0 = (0.5 + 0.5 * Math.sin(hue)) * 255, G0 = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, B0 = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
    for (let gi = S.trail.length - 1; gi >= 0; gi--) {
      const [gx, gy] = S.trail[gi], f = gi === 0 ? 1 : 0.18 * (1 - gi / S.trail.length);
      for (const [lx, ly] of CELLS) {
        const x = Math.round(gx + lx), y = Math.round(gy + ly);
        if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
        const v = (gi === 0 ? 1.05 : f) + S.flash * 0.8;
        g.set(x, y, ramp(0.4 + clamp(v) * 0.6), clamp(R0 * v + S.flash * 255, 0, 255), clamp(G0 * v + S.flash * 255, 0, 255), clamp(B0 * v + S.flash * 255, 0, 255), gi === 0 ? 2 : 1);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to shove it · tap to kick it off',
    bloom: { strength: 1.2, knee: 0.38, weights: [0.55, 0.85, 0.75, 0.55], exposure: 1.05, spread: 1.2 },
  };
})());
