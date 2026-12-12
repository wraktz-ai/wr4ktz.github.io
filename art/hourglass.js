/* "Hourglass" — sand slipping through the waist, the top cone sinking as the bottom cone builds,
   grains glinting as they fall. Tap to flip it; drag to tip it and let the sand lean. */
ASCII.register('hourglass', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 70, ROWS = 56;
  const CX = COLS / 2, TOP = 6, MID = ROWS / 2, BOT = ROWS - 6, HW = 20;   // half-width at the mouths
  const DUR = 9;                                                            // seconds to drain

  function init(S) { S.t = 0; S.f = 0; S.flip = 0; S.tilt = 0; S.grains = []; }
  // half width of the glass at row y (triangle narrowing to the neck at MID)
  function widthAt(y) {
    if (y <= MID) return Math.max(1.2, HW * (MID - y) / (MID - TOP));
    return Math.max(1.2, HW * (y - MID) / (BOT - MID));
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt;
    S.tilt = mix(S.tilt, I.down ? (I.nx - 0.5) * 0.5 : 0, clamp(dt * 3));
    if (I.taps.length && S.flip === 0) { S.flip = 1; }
    if (S.flip > 0) { S.flip = Math.min(1.0001, S.flip + dt * 2); if (S.flip >= 1) { S.flip = 0; S.f = 0; S.grains = []; } }
    // drain
    if (S.flip === 0) S.f = clamp(S.f + dt / DUR);
    const flipRot = S.flip > 0 ? S.flip * Math.PI : 0;        // visual flip tween (just a squash)
    const squash = Math.abs(Math.cos(flipRot));

    // glass outline
    for (let y = TOP; y <= BOT; y++) {
      const w = widthAt(y);
      g.set(CX - w, y, y < MID ? '\\' : '/', 120, 150, 190, 3);
      g.set(CX + w, y, y < MID ? '/' : '\\', 120, 150, 190, 3);
    }
    for (let x = -HW; x <= HW; x++) { g.set(CX + x, TOP - 1, '_', 150, 170, 200, 3); g.set(CX + x, BOT + 1, '_', 150, 170, 200, 3); }
    for (let x = -HW - 1; x <= HW + 1; x++) { g.set(CX + x, TOP - 2, '=', 170, 140, 90, 4); g.set(CX + x, BOT + 2, '=', 170, 140, 90, 4); }

    // top sand: surface drops as f rises
    const topFill = 1 - S.f;
    const topSurf = mix(TOP + 1, MID - 1, 1 - topFill);
    for (let y = Math.ceil(topSurf); y < MID; y++) {
      const w = widthAt(y) * squash;
      for (let x = -w + 1; x <= w - 1; x++) { const n = h01((CX + x) | 0, y); g.set(CX + x + S.tilt * (MID - y), y, n > 0.5 ? '#' : ramp(0.6 + n * 0.3), mix(200, 240, n), mix(150, 190, n), mix(70, 110, n), 2); }
    }
    // falling stream through the neck
    if (S.f < 1 && S.flip === 0) for (let y = MID; y < BOT - 1; y++) { if (h01((S.t * 40 | 0) + y, y) > 0.35) g.set(CX + (Math.random() - 0.5) * 1.5, y, '.', 240, 200, 120, 5); }
    // bottom pile: rises as f rises, mounded
    const pileH = S.f * (BOT - MID - 1);
    for (let y = BOT - 1; y > BOT - 1 - pileH; y--) {
      const depth = BOT - 1 - y;
      const w = Math.min(widthAt(y) - 1, depth * 0.9 + 1) * squash;      // mound shape
      for (let x = -w; x <= w; x++) { const n = h01((CX + x) | 0, y + 7); g.set(CX + x + S.tilt * depth, y, n > 0.5 ? '#' : ramp(0.6 + n * 0.3), mix(200, 240, n), mix(150, 190, n), mix(70, 110, n), 2); }
    }
  }

  return { cols: COLS, rows: ROWS, still: 4.0, sim: true, frame, weight: 'bold',
    hint: 'tap to flip · drag to tip it',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 1.0, 0.8, 0.5], exposure: 1.05, spread: 1.1 } };
})());
