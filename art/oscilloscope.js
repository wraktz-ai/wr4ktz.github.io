/* "Oscilloscope" — a phosphor trace drawing Lissajous loops and waveforms on a glowing CRT grid,
   the beam leaving a fading green tail. Drag to bend the frequencies; tap to change the signal. */
ASCII.register('oscilloscope', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 110, ROWS = 50, CX = COLS / 2, CY = ROWS / 2;
  const RX = COLS * 0.42, RY = ROWS * 0.42;
  const MODES = 3;

  function init(S) { S.t = 0; S.mode = 0; S.fx = 3; S.fy = 2; S.ph = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    if (I.down) { S.fx = 1 + Math.round(I.nx * 5); S.fy = 1 + Math.round((1 - I.ny) * 5); }
    if (I.taps.length) S.mode = (S.mode + 1) % MODES;
    S.ph += dt * 0.8;

    // graticule
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const major = (x % 10 === CX % 10) || (y % 5 === CY % 5);
      const centre = (Math.abs(x - CX) < 1) || (Math.abs(y - CY) < 1);
      if (centre) g.set(x, y, Math.abs(y - CY) < 1 ? '-' : '|', 30, 90, 60, 1);
      else if (major && (x % 10 === 0 || y % 5 === 0)) g.set(x, y, '.', 16, 50, 34, 0);
    }

    // the trace: sample many points, brightest at the head, fading along the tail
    const SAMPLES = 320, TAIL = 2.4;
    for (let i = 0; i < SAMPLES; i++) {
      const u = i / SAMPLES;
      const age = (1 - u);                                      // 0 head .. 1 tail-end
      let x, y;
      if (S.mode === 0) {                                       // Lissajous
        const a = u * Math.PI * 2 * 1 + T;
        x = CX + Math.sin(a * S.fx) * RX;
        y = CY + Math.sin(a * S.fy + S.ph) * RY;
      } else if (S.mode === 1) {                                // scrolling sine sum
        x = u * COLS;
        y = CY + (Math.sin(u * S.fx * 6.28 + T * 3) * 0.5 + Math.sin(u * S.fy * 12.56 - T * 2) * 0.3) * RY;
      } else {                                                  // spinning rose
        const a = u * Math.PI * 2 * S.fx + T;
        const r = Math.cos(a * (S.fy)) ;
        x = CX + Math.cos(a) * r * RX;
        y = CY + Math.sin(a) * r * RY;
      }
      const v = clamp(1 - age / (TAIL / 2)) * 0.7 + 0.3;
      g.set(x, y, v > 0.8 ? '#' : v > 0.5 ? 'o' : ramp(0.3 + v * 0.4), 60 * (1 - v) + 40, 255 * v, 90 * v + 30, 6);
    }
    // bright beam head
    // (head is i=0 above; add a glow dot)
    g.set(CX + (S.mode === 1 ? -RX : Math.sin(T * S.fx) * RX), CY + Math.sin((S.mode === 1 ? 0 : T * S.fy) + S.ph) * RY, '@', 180, 255, 200, 8);

    // frame label
    const tag = `CH1  ${S.fx}:${S.fy}  ${['X-Y', 'WAVE', 'ROSE'][S.mode]}`;
    for (let i = 0; i < tag.length; i++) g.set(3 + i, 2, tag[i], 80, 220, 140, 5);
  }

  return { cols: COLS, rows: ROWS, still: 1.5, sim: true, frame, weight: 'bold',
    hint: 'drag to tune the frequencies · tap to switch signal',
    bloom: { strength: 1.5, knee: 0.28, weights: [0.7, 1.0, 0.95, 0.6], exposure: 1.14, spread: 1.3 } };
})());
