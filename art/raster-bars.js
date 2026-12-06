/* "Raster Bars" — the copper bars of an 8-bit demo, glossy colour bands sliding up and down the
   screen over a field of stars. Move to spread them; tap to recolour. */
ASCII.register('raster-bars', (() => {
  const { clamp, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 72, A = 0.5;
  const CY = ROWS / 2, NB = 8, H = 5.5;

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.hoff ??= 0; S.spread ??= 1;
    for (const _ of I.taps) S.hoff += 1.3;
    S.spread += ((I.over ? 0.5 + I.ny * 1.1 : 1) - S.spread) * 0.05;
    // starfield behind the bars
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const hs = h01(x * 7 + 1, y * 13 + 3);
      if (hs > 0.978) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + hs * 40)); g.set(x, y, ramp(0.3 + tw * 0.4), 150 * tw, 160 * tw, 190 * tw, -1); }
    }
    for (let i = 0; i < NB; i++) {
      const yc = CY + Math.sin(t * 0.7 + i * 0.82) * (ROWS * 0.37) * S.spread;
      const hue = (i / NB) * 6.283 + S.hoff + t * 0.15;
      const R0 = (0.5 + 0.5 * Math.sin(hue)) * 255, G0 = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, B0 = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
      const y0 = Math.max(0, Math.floor(yc - H)), y1 = Math.min(ROWS - 1, Math.ceil(yc + H));
      for (let y = y0; y <= y1; y++) {
        const dd = (y - yc) / H; if (Math.abs(dd) > 1) continue;
        const prof = Math.sqrt(1 - dd * dd);                  // rounded bar profile
        const spec = clamp(1 - Math.abs(dd + 0.4) * 5);       // specular highlight above centre
        const v = prof * 0.95 + spec * 0.55;
        const R = R0 * prof + 255 * spec, G = G0 * prof + 255 * spec, B = B0 * prof + 255 * spec;
        for (let x = 0; x < COLS; x++) {
          const sh = 0.9 + 0.1 * Math.sin(x * 0.25 - t * 1.5);
          g.set(x, y, ramp(0.3 + v * 0.7), R * sh, G * sh, B * sh, i);
        }
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to spread the bars · tap to recolour',
    bloom: { strength: 1.25, knee: 0.34, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.1, spread: 1.25 },
  };
})());
