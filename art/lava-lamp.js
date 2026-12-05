/* "Lava" — fat blobs of wax drifting and merging in a warm lamp.
   Move the pointer to push a blob around with it; tap to pinch off a new one.
   The lamp keeps a few blobs alive on its own. */
ASCII.register('lava-lamp', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 86, ROWS = 64, A = 0.5, LOOP = 24;
  const r = rng(808);
  const THR = 2.2;    // metaball surface threshold
  // base blobs: cx, speed, phase, radius, xphase
  const base = Array.from({ length: 4 }, () => ({ x: 0.28 + r() * 0.44, sp: 0.1 + r() * 0.16, ph: r() * 6.28, rad: 0.16 + r() * 0.08, xp: r() * 6.28, xa: 0.04 + r() * 0.05 }));

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    t %= LOOP;
    S.extra ??= [];     // tapped-in blobs {x,y,rad,born}
    S.px ??= 0.5; S.py ??= 0.5;
    if (I.over) { S.px = I.nx; S.py = I.ny; }
    for (const tp of I.taps) { S.extra.push({ x: tp.x / COLS, y: tp.y / ROWS, rad: 0.1 + Math.random() * 0.05, vy: -0.05 }); if (S.extra.length > 6) S.extra.shift(); }

    // advance tapped blobs: they bob up like real wax
    for (const b of S.extra) { b.vy += (0.5 - b.y) * 0.002; b.y += b.vy * I.dt; b.vy *= 0.99; b.x += Math.sin(t + b.rad * 30) * 0.0006; }

    // assemble the field sources
    const src = [];
    for (const b of base) {
      const y = 0.5 + 0.42 * Math.sin(b.ph + t * b.sp * 6.28 / 3);
      const x = clamp(b.x + b.xa * Math.sin(b.xp + t * 0.4), 0.12, 0.88);
      src.push([x, y, b.rad]);
    }
    for (const b of S.extra) src.push([b.x, clamp(b.y, 0.05, 0.95), b.rad]);
    if (I.over) src.push([S.px, S.py, 0.16]);   // the pointer is a blob

    for (let y = 0; y < ROWS; y++) {
      const ny = y / ROWS;
      for (let x = 0; x < COLS; x++) {
        const nx = x / COLS;
        let f = 0;
        for (const [bx, by, br] of src) {
          const dx = (nx - bx) * A * 1.9, dy = ny - by;
          f += (br * br) / (dx * dx + dy * dy + 0.0008);
        }
        if (f < THR) continue;
        const surf = clamp((f - THR) * 0.5);
        // vertical heat gradient: deep red at the base, orange/yellow at the top
        const heat = clamp(0.25 + (1 - ny) * 0.7 + surf * 0.3);
        const R = mix(150, 255, heat);
        const G = mix(20, 200, heat * heat);
        const B = mix(8, 60, heat);
        g.setI(y * COLS + x, ramp(clamp(0.3 + surf)), R, G, B);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 6, sim: true, frame, weight: 'bold', hint: 'move to push the wax · tap to pinch off a blob',
    bloom: { strength: 1.2, knee: 0.35, weights: [0.7, 0.9, 0.8, 0.6], exposure: 1.05, spread: 1.3 } };
})());
