/* "Glitch" — a corrupted signal: the WR4KTZ wordmark torn by datamosh, RGB-split fringes,
   displaced scanline blocks and bursts of static.
   Move the pointer to drive the corruption harder; tap to blow it out. */
ASCII.register('glitch', (() => {
  const { rng, clamp, noise, h01 } = ASCII.util;
  const COLS = 152, ROWS = 72, A = 0.5;
  const r = rng(404);
  const FONT = {
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  };
  const WORD = 'WR4KTZ', ON = [];
  (() => { const SC = 3, lw = 5 * SC, gap = 4, total = WORD.length * lw + (WORD.length - 1) * gap, ox = (COLS - total) / 2 | 0, oy = (ROWS - 7 * SC) / 2 | 0;
    WORD.split('').forEach((ch, li) => { const rows = FONT[ch], bx = ox + li * (lw + gap); for (let ry = 0; ry < 7 * SC; ry++) for (let rx = 0; rx < lw; rx++) if (rows[(ry / SC) | 0][(rx / SC) | 0] === '1') ON.push([bx + rx, oy + ry]); }); })();
  const NG = '▓▒░#%&$?/\\<>=+*01nz'.split('');

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.spike ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.spike = 1;
    S.spike = Math.max(0, S.spike - dt * 1.3);
    const amt = clamp(0.12 + (I.over ? 0.45 : 0) + S.spike * 1.1 + (h01((t * 8) | 0, 1) > 0.88 ? 0.4 : 0));  // corruption level

    // dark background with faint rolling bars
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const b = 6 + 6 * Math.sin(y * 0.3 - t * 3); g.setI(y * COLS + x, ASCII.gi('·'), b * 0.5, b * 0.6, b * 0.8); }

    // per-row horizontal displacement (block shear)
    const shift = (y) => { const band = (y / 5) | 0; return (noise(band * 1.7, t * 3) - 0.5) * amt * 40 * (h01(band, (t * 2) | 0) > 0.6 ? 1 : 0.2); };
    const split = amt * 5;

    // the wordmark with RGB split
    for (const [x, y] of ON) {
      const sx = x + shift(y);
      g.set(sx - split, y, '▓', 255, 20, 60, 4);            // red fringe
      g.set(sx + split, y, '▓', 40, 120, 255, 4);           // blue fringe
      g.set(sx, y, '█', 230, 245, 255, 5);                   // white core
    }

    // static bursts on random rows
    for (let y = 0; y < ROWS; y++) {
      if (h01(y, (t * 6) | 0) < amt * 0.5) {
        const sh = shift(y);
        for (let x = 0; x < COLS; x++) { if (r() < 0.5) continue; const c = h01(x, y + (t * 30 | 0)); g.set(x + sh, y, NG[(c * NG.length) | 0], 80 + c * 175, 90 + c * 120, 110 + c * 145, 3); }
      }
    }
    // a scan tear: everything near one line flares
    const tear = ((t * 17) % ROWS) | 0;
    if (amt > 0.3) for (let x = 0; x < COLS; x++) { g.set(x, tear, '─', 180, 230, 255, 6); }

    // HUD label flickering
    if (h01((t * 4) | 0, 5) > 0.3) { const msg = amt > 0.5 ? 'SIGNAL LOST' : 'WR4KTZ // LIVE'; const bx = 3; for (let i = 0; i < msg.length; i++) g.set(bx + i, 2, msg[i], 120, 255, 160, 7); }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 1.5, frame, weight: 'bold',
    hint: 'move to corrupt harder · tap to blow it out',
    bloom: { strength: 1.3, knee: 0.33, weights: [0.7, 0.95, 0.85, 0.6], exposure: 1.1, spread: 1.25 },
  };
})());
