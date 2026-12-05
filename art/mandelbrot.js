/* "Mandelbrot" — an endless dive into the fractal, in color.
   It zooms on its own; drag to steer where you're heading, hold to dive faster, tap to pull back out. */
ASCII.register('mandelbrot', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 66, A = 0.5, LOOP = 1e9;
  const ASPECT = (COLS * A) / ROWS;
  // a classic seahorse-valley target to fall toward
  const TX = -0.743643887, TY = 0.131825904;

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.cx ??= -0.5; S.cy ??= 0; S.zoom ??= 2.6; S.dir ??= -1;
    for (const _ of I.taps) S.dir *= -1;                      // tap reverses the dive
    const rate = (I.down ? 1.8 : 0.5) * S.dir;
    S.zoom *= Math.exp(-rate * Math.min(I.dt, 0.05));
    S.zoom = clamp(S.zoom, 4e-6, 3.2);
    // ease the center toward the target as we fall in; drag nudges it
    const pull = S.zoom < 2 ? (1 - Math.pow(0.3, I.dt)) * 0.5 : 0;
    S.cx = mix(S.cx, TX, pull); S.cy = mix(S.cy, TY, pull);
    if (I.down) { S.cx += I.dx * S.zoom * 0.02; S.cy += I.dy * S.zoom * 0.02; }

    const maxIter = Math.min(220, 60 + Math.round(-Math.log(S.zoom) * 24));
    const sc = S.zoom;
    for (let py = 0; py < ROWS; py++) {
      const y0 = S.cy + ((py + 0.5) / ROWS - 0.5) * sc;
      for (let px = 0; px < COLS; px++) {
        const x0 = S.cx + (((px + 0.5) / COLS - 0.5) * sc * ASPECT);
        let x = 0, y = 0, i = 0, x2 = 0, y2 = 0;
        while (x2 + y2 <= 4 && i < maxIter) { y = 2 * x * y + y0; x = x2 - y2 + x0; x2 = x * x; y2 = y * y; i++; }
        if (i >= maxIter) continue;                            // inside the set: black
        const sm = i + 1 - Math.log(Math.log(Math.sqrt(x2 + y2))) / Math.LN2;  // smooth iteration
        const h = sm * 0.11 + t0 * 0.15;                       // cyclic palette, slowly drifting
        const R = 0.5 + 0.5 * Math.sin(h);
        const Gc = 0.5 + 0.5 * Math.sin(h + 2.1);
        const B = 0.5 + 0.5 * Math.sin(h + 4.2);
        const v = clamp(0.25 + sm / maxIter * 1.8);
        g.setI(py * COLS + px, ramp(v), R * 255 * v + 20, Gc * 255 * v + 15, B * 255 * v + 30);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: 60, still: 2, frame, weight: 'bold', hint: 'drag to steer · hold to dive · tap to zoom out',
    bloom: { strength: 1.1, knee: 0.4, weights: [0.6, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 } };
})());
