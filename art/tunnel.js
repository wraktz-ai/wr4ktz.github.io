/* "Tunnel" — an endless neon shaft rushing toward you.
   Move the pointer to steer where it's heading; press and hold to punch into hyperspace. */
ASCII.register('tunnel', (() => {
  const { clamp, mix, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 132, ROWS = 58, A = 0.5, LOOP = 1e9;   // never visibly loops; scroll lives in state
  const CX = COLS / 2, CY = ROWS / 2;

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.z ??= 0; S.sx ??= 0; S.sy ??= 0; S.warp ??= 0;
    const warpT = I.down ? 1 : 0;
    S.warp += (warpT - S.warp) * (1 - Math.pow(0.02, I.dt));
    const speed = 0.55 + S.warp * 2.2;
    S.z += speed * I.dt;
    // steer the vanishing point toward the pointer
    const tx = I.over ? (I.nx - 0.5) * 0.9 : 0, ty = I.over ? (I.ny - 0.5) * 0.9 : 0;
    S.sx += (tx - S.sx) * (1 - Math.pow(0.05, I.dt));
    S.sy += (ty - S.sy) * (1 - Math.pow(0.05, I.dt));

    const vx = CX + S.sx * COLS, vy = CY + S.sy * ROWS;
    const maxR = Math.hypot(COLS * A, ROWS) * 0.5;
    for (let y = 0; y < ROWS; y++) {
      const dy = (y - vy);
      for (let x = 0; x < COLS; x++) {
        const dx = (x - vx) * A;
        const r = Math.hypot(dx, dy) + 1e-3;
        const depth = 9 / r + S.z;                       // 1/r gives the rush-forward feel
        const ang = Math.atan2(dy, dx) / (2 * Math.PI) + 0.5;   // 0..1 around
        // brick texture on the wall: staggered rings and columns
        const ring = Math.floor(depth * 2.0);
        const col = Math.floor((ang + (ring & 1) * 0.5 / 16) * 16);
        const mortar = (Math.abs((depth * 2.0 % 1) - 0.5) > 0.42 || Math.abs((((ang * 16) % 1)) - 0.5) > 0.42) ? 0.35 : 1;
        const grime = 0.7 + 0.3 * fbm(col * 1.7 + 3, ring * 0.9, 3);
        const depthShade = clamp(r / maxR);              // edges (near wall) bright, throat dark
        let lum = (0.2 + 0.8 * depthShade) * mortar * grime;
        lum *= 1 + S.warp * 0.9;
        if (lum < 0.05) continue;
        // hue cycles as you fly down the shaft: cyan -> magenta -> violet
        const hue = 0.5 + 0.5 * Math.sin(depth * 0.8);
        const R = lum * mix(30, 255, hue);
        const G = lum * mix(235, 50, hue);
        const B = lum * 255;
        g.setI(y * COLS + x, ramp(clamp(lum)), R, G, B);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: 60, still: 3, frame, weight: 'bold', hint: 'move to steer · hold to warp',
    bloom: { strength: 1.4, knee: 0.3, weights: [0.7, 0.95, 0.9, 0.7], exposure: 1.05, spread: 1.3 } };
})());
