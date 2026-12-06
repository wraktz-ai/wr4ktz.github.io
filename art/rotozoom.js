/* "Rotozoom" — the old-school trick of spinning and zooming a flat texture, here a chequer of
   flowing colour that wheels endlessly past. Move to steer the zoom; tap to shift the palette. */
ASCII.register('rotozoom', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 88, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2;

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.hoff ??= 0;
    for (const _ of I.taps) S.hoff += 1.7;
    const baseZoom = 0.55 + 0.4 * Math.sin(t * 0.35);
    const zoom = baseZoom * (I.over ? 0.5 + I.ny * 1.4 : 1);
    const rot = t * 0.5, cs = Math.cos(rot), sn = Math.sin(rot);
    const panx = Math.sin(t * 0.21) * 40 + (I.over ? (I.nx - 0.5) * 60 : 0), pany = Math.cos(t * 0.17) * 40;
    for (let y = 0; y < ROWS; y++) {
      const dy = y - CY;
      for (let x = 0; x < COLS; x++) {
        const dx = (x - CX) * A;
        const u = (dx * cs - dy * sn) * zoom + panx, v = (dx * sn + dy * cs) * zoom + pany;
        const tu = Math.floor(u * 0.18), tv = Math.floor(v * 0.18);
        const checker = (tu + tv) & 1;
        const hue = (tu * 0.6 + tv * 0.37) + S.hoff + t * 0.25;   // each tile its own flowing colour
        const sub = 0.6 + 0.4 * Math.sin(u * 0.12) * Math.cos(v * 0.12);  // soft shading inside tiles
        const br = (checker ? 1.0 : 0.5) * sub;
        const vv = clamp(0.25 + br);
        const R = (0.5 + 0.5 * Math.sin(hue)) * 255, G = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, B = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
        g.setI(y * COLS + x, ramp(0.25 + vv * 0.7), R * vv, G * vv, B * vv);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'move to steer the zoom · tap to shift the palette',
    bloom: { strength: 1.05, knee: 0.42, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 },
  };
})());
